-- Winter Spruce rc.7: remove the retired Paper Notes table.
--
-- The Paper Notes screen and its code were removed in rc.6 and the table is
-- empty. The migration stops if it finds any row, so no note can be lost. The
-- three account-deletion functions no longer count or look for notes; nothing
-- else in them changes. The shared trigger function handle_updated_at() stays.

do $$
begin
  if exists (select 1 from public.paper_notes) then
    raise exception 'public.paper_notes is not empty: nothing was removed';
  end if;
end;
$$;

-- 1. Account-deletion functions without notes ----------------------------------------

create or replace function private.profile_requires_preservation(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    exists (
      select 1
      from public.authors a
      where a.created_by = p_user_id
         or a.owner_id = p_user_id
    )
    or exists (
      select 1
      from public.papers p
      where p.owner_id = p_user_id
    )
    or exists (
      select 1
      from public.access_invitations ai
      where ai.invited_by = p_user_id
         or ai.owner_id = p_user_id
    )
    or exists (
      select 1
      from public.daily_logs dl
      where dl.owner_id = p_user_id
    )
    or exists (
      select 1
      from public.planning_periods pp
      where pp.owner_id = p_user_id
    )
    or exists (
      select 1
      from public.activity_labels al
      where al.owner_id = p_user_id
    )
    or exists (
      select 1
      from public.location_labels ll
      where ll.owner_id = p_user_id
    );
$$;

create or replace function private.get_managed_account_deletion_plan(p_user_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner_id uuid := auth.uid();
  v_author_count integer := 0;
  v_email text;
  v_preserve_profile boolean := false;
begin
  if v_owner_id is null
     or not private.is_dashboard_owner(v_owner_id) then
    raise exception 'Dashboard owner access required'
      using errcode = '42501';
  end if;

  if p_user_id is null or p_user_id = v_owner_id then
    raise exception 'The dashboard owner account cannot be deleted here'
      using errcode = '22023';
  end if;

  if exists (
    select 1
    from public.dashboard_members dm
    where dm.user_id = p_user_id
      and dm.role = 'owner'
  ) or exists (
    select 1
    from public.papers p
    where p.owner_id = p_user_id
  ) then
    raise exception 'Owner accounts cannot be deleted from another dashboard'
      using errcode = '42501';
  end if;

  if exists (
    select 1
    from public.dashboard_members dm
    where dm.user_id = p_user_id
      and dm.owner_id <> v_owner_id
  ) or exists (
    select 1
    from public.paper_members pm
    join public.papers p
      on p.id = pm.paper_id
    where pm.user_id = p_user_id
      and p.owner_id <> v_owner_id
  ) or exists (
    select 1
    from public.paper_website_editors pwe
    join public.papers p
      on p.id = pwe.paper_id
    where pwe.user_id = p_user_id
      and p.owner_id <> v_owner_id
  ) then
    raise exception 'This account is also used by another dashboard'
      using errcode = '42501';
  end if;

  select p.email
    into v_email
  from public.profiles p
  where p.id = p_user_id
    and p.deactivated_at is null;

  if not found then
    raise exception 'Managed account not found'
      using errcode = 'P0002';
  end if;

  select count(*)
    into v_author_count
  from public.authors a
  where a.created_by = p_user_id;

  v_preserve_profile := private.profile_requires_preservation(p_user_id);

  return jsonb_build_object(
    'user_id', p_user_id,
    'email', v_email,
    'author_count', v_author_count,
    'preserve_profile', v_preserve_profile
  );
end;
$$;

create or replace function private.finalize_managed_account_deletion(p_user_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner_id uuid := auth.uid();
  v_author_count integer := 0;
  v_preserve_profile boolean := false;
begin
  if v_owner_id is null
     or not private.is_dashboard_owner(v_owner_id) then
    raise exception 'Dashboard owner access required'
      using errcode = '42501';
  end if;

  if p_user_id is null or p_user_id = v_owner_id then
    raise exception 'The dashboard owner account cannot be deleted here'
      using errcode = '22023';
  end if;

  if exists (
    select 1
    from public.dashboard_members dm
    where dm.user_id = p_user_id
      and dm.role = 'owner'
  ) or exists (
    select 1
    from public.papers p
    where p.owner_id = p_user_id
  ) then
    raise exception 'Owner accounts cannot be deleted from another dashboard'
      using errcode = '42501';
  end if;

  -- Same check as get_managed_account_deletion_plan, so the final step cannot
  -- run for an account that another dashboard still uses.
  if exists (
    select 1
    from public.dashboard_members dm
    where dm.user_id = p_user_id
      and dm.owner_id <> v_owner_id
  ) or exists (
    select 1
    from public.paper_members pm
    join public.papers p
      on p.id = pm.paper_id
    where pm.user_id = p_user_id
      and p.owner_id <> v_owner_id
  ) or exists (
    select 1
    from public.paper_website_editors pwe
    join public.papers p
      on p.id = pwe.paper_id
    where pwe.user_id = p_user_id
      and p.owner_id <> v_owner_id
  ) then
    raise exception 'This account is also used by another dashboard'
      using errcode = '42501';
  end if;

  if not exists (
    select 1
    from public.profiles p
    where p.id = p_user_id
  ) then
    raise exception 'Managed account not found'
      using errcode = 'P0002';
  end if;

  select count(*)
    into v_author_count
  from public.authors a
  where a.created_by = p_user_id;

  delete from public.dashboard_members
  where owner_id = v_owner_id
    and user_id = p_user_id
    and role = 'viewer';

  delete from public.paper_website_editors pwe
  using public.papers p
  where pwe.paper_id = p.id
    and p.owner_id = v_owner_id
    and pwe.user_id = p_user_id;

  update public.access_invitations
  set
    status = case
      when status in ('pending', 'sent', 'failed') then 'cancelled'
      else status
    end,
    cancelled_at = case
      when status in ('pending', 'sent', 'failed') then coalesce(cancelled_at, now())
      else cancelled_at
    end,
    auth_user_id = null,
    updated_at = now()
  where owner_id = v_owner_id
    and auth_user_id = p_user_id;

  update public.authors
  set profile_id = null
  where profile_id = p_user_id;

  v_preserve_profile := private.profile_requires_preservation(p_user_id);

  if v_preserve_profile then
    update public.profiles
    set
      email = null,
      deactivated_at = coalesce(deactivated_at, now()),
      updated_at = now()
    where id = p_user_id;
  else
    delete from public.profiles
    where id = p_user_id;
  end if;

  return jsonb_build_object(
    'user_id', p_user_id,
    'author_count', v_author_count,
    'profile_preserved', v_preserve_profile
  );
end;
$$;

-- 2. The table, with its policies, triggers and indexes ----------------------------

drop table public.paper_notes;

drop function private.preserve_paper_note_creator();

notify pgrst, 'reload schema';
