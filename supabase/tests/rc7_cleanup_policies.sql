-- Clean-up suite for Winter Spruce rc.7: Paper Notes removal and the Website
-- Editor assignments policy.
--
-- Run the whole file in the Supabase SQL editor after the two rc.7 clean-up
-- migrations. It needs no test accounts and no placeholders: it creates
-- synthetic profiles, acts as the Dashboard Owner, as a synthetic Website
-- Editor and as an unknown signed-in user, and always ends with ROLLBACK, so
-- nothing it writes persists and no real account is changed.
-- A failed assertion raises an exception naming the check; success ends with
-- a single row: 'rc.7 clean-up suite passed'.

begin;

-- Setup (as the database owner) -------------------------------------------------------

do $$
declare
  v_owner_id uuid;
  v_paper_id uuid;
  v_editor_id uuid := gen_random_uuid();
  v_author_id uuid := gen_random_uuid();
begin
  select dm.owner_id
    into v_owner_id
  from public.dashboard_members dm
  where dm.role = 'owner'
    and dm.user_id = dm.owner_id
  limit 1;

  if v_owner_id is null then
    raise exception 'Precondition: no Dashboard Owner found';
  end if;

  select p.id
    into v_paper_id
  from public.papers p
  where p.owner_id = v_owner_id
  order by p.id
  limit 1;

  if v_paper_id is null then
    raise exception 'Precondition: the Owner needs at least one Paper';
  end if;

  insert into public.profiles (id, full_name, email)
  values
    (v_editor_id, 'rc.7 QA editor', 'rc7-qa-editor'),
    (v_author_id, 'rc.7 QA author creator', 'rc7-qa-author');

  insert into public.paper_website_editors (paper_id, user_id)
  values (v_paper_id, v_editor_id);

  -- An account that added an author must be kept as a deactivated profile.
  insert into public.authors (owner_id, created_by, full_name)
  values (v_owner_id, v_author_id, 'rc.7 QA author');

  perform set_config('rc7.owner_id', v_owner_id::text, true);
  perform set_config('rc7.editor_id', v_editor_id::text, true);
  perform set_config('rc7.author_id', v_author_id::text, true);
end;
$$;

-- The table and its helper are gone, and no function mentions them ---------------------

do $$
declare
  v_functions text[];
begin
  if to_regclass('public.paper_notes') is not null then
    raise exception 'public.paper_notes still exists';
  end if;

  select array_agg(p.oid::regprocedure::text)
    into v_functions
  from pg_proc p
  join pg_namespace n
    on n.oid = p.pronamespace
  where n.nspname in ('public', 'private')
    and p.prosrc ilike '%paper_note%';

  if v_functions is not null then
    raise exception 'Functions still use Paper Notes: %', v_functions;
  end if;

  if (
    select count(*)
    from pg_index i
    join pg_attribute a
      on a.attrelid = i.indrelid
     and a.attnum = i.indkey[0]
    where i.indrelid = 'public.conference_presentations'::regclass
      and i.indnatts = 1
      and a.attname = 'paper_id'
  ) <> 1 then
    raise exception 'conference_presentations needs exactly one index on paper_id';
  end if;
end;
$$;

-- Website Editor assignments: own rows, all rows for the Owner, none otherwise ---------

do $$
declare
  v_owner_id uuid := current_setting('rc7.owner_id')::uuid;
  v_editor_id uuid := current_setting('rc7.editor_id')::uuid;
  v_total bigint;
  v_seen bigint;
begin
  select count(*)
    into v_total
  from public.paper_website_editors pwe
  join public.papers p
    on p.id = pwe.paper_id
  where p.owner_id = v_owner_id;

  perform set_config('request.jwt.claims', json_build_object('sub', v_owner_id, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
  select count(*) into v_seen from public.paper_website_editors;

  if v_seen <> v_total then
    raise exception 'The Owner sees % assignments, expected %', v_seen, v_total;
  end if;

  perform set_config('request.jwt.claims', json_build_object('sub', v_editor_id, 'role', 'authenticated')::text, true);
  select count(*) into v_seen from public.paper_website_editors;

  if v_seen <> 1 then
    raise exception 'A Website Editor sees % assignments, expected only their own', v_seen;
  end if;

  perform set_config('request.jwt.claims', json_build_object('sub', gen_random_uuid(), 'role', 'authenticated')::text, true);
  select count(*) into v_seen from public.paper_website_editors;

  if v_seen <> 0 then
    raise exception 'An unknown user sees Website Editor assignments';
  end if;

  perform set_config('role', 'none', true);
end;
$$;

-- Account deletion: refused for non-Owners and for the Owner's own account -------------

do $$
declare
  v_owner_id uuid := current_setting('rc7.owner_id')::uuid;
  v_editor_id uuid := current_setting('rc7.editor_id')::uuid;
begin
  perform set_config('request.jwt.claims', json_build_object('sub', v_editor_id, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);

  begin
    perform public.get_managed_account_deletion_plan(v_editor_id);
    raise exception 'A non-Owner read a deletion plan';
  exception
    when insufficient_privilege then
      null;
  end;

  begin
    perform public.finalize_managed_account_deletion(v_editor_id);
    raise exception 'A non-Owner deleted an account';
  exception
    when insufficient_privilege then
      null;
  end;

  perform set_config('request.jwt.claims', json_build_object('sub', v_owner_id, 'role', 'authenticated')::text, true);

  begin
    perform public.finalize_managed_account_deletion(v_owner_id);
    raise exception 'The Owner account was deleted';
  exception
    when invalid_parameter_value then
      null;
  end;

  perform set_config('role', 'none', true);
end;
$$;

-- Account deletion: the plan and the final step still work without notes ---------------

do $$
declare
  v_owner_id uuid := current_setting('rc7.owner_id')::uuid;
  v_editor_id uuid := current_setting('rc7.editor_id')::uuid;
  v_author_id uuid := current_setting('rc7.author_id')::uuid;
  v_plan jsonb;
  v_result jsonb;
begin
  perform set_config('request.jwt.claims', json_build_object('sub', v_owner_id, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);

  v_plan := public.get_managed_account_deletion_plan(v_editor_id);

  if (v_plan ->> 'preserve_profile')::boolean
     or (v_plan ->> 'author_count')::integer <> 0
     or v_plan ? 'note_count' then
    raise exception 'Unexpected plan for an account with no records: %', v_plan;
  end if;

  v_result := public.finalize_managed_account_deletion(v_editor_id);

  if (v_result ->> 'profile_preserved')::boolean
     or v_result ? 'note_count' then
    raise exception 'Unexpected result for an account with no records: %', v_result;
  end if;

  v_result := public.finalize_managed_account_deletion(v_author_id);

  if not (v_result ->> 'profile_preserved')::boolean
     or (v_result ->> 'author_count')::integer <> 1 then
    raise exception 'An account that added an author must be preserved: %', v_result;
  end if;

  perform set_config('role', 'none', true);

  if exists (select 1 from public.profiles where id = v_editor_id)
     or exists (select 1 from public.paper_website_editors where user_id = v_editor_id) then
    raise exception 'The deleted account left records behind';
  end if;

  if not exists (
    select 1
    from public.profiles
    where id = v_author_id
      and email is null
      and deactivated_at is not null
  ) then
    raise exception 'The preserved account was not deactivated';
  end if;
end;
$$;

select 'rc.7 clean-up suite passed' as result;

rollback;
