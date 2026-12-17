-- External publication details suite for Winter Spruce rc.7.
--
-- Run the whole file in the Supabase SQL editor after the
-- 20261217085912_add_external_publication_details.sql migration. It needs no
-- test accounts and no placeholders: it acts as the Dashboard Owner, as an
-- unknown signed-in user and as anonymous, and uses an existing Viewer or
-- Website Editor only if one exists. It creates synthetic publications and
-- always ends with ROLLBACK, so nothing it writes persists.
-- A failed assertion raises an exception naming the check; success ends with
-- a single row: 'rc.7 external publication details suite passed', and whether
-- the Viewer and Website Editor checks ran.

begin;

-- Setup (as the database owner) -------------------------------------------------------

do $$
declare
  v_owner_id uuid;
  v_viewer_id uuid;
  v_editor_id uuid;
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

  select dm.user_id
    into v_viewer_id
  from public.dashboard_members dm
  where dm.role = 'viewer'
    and dm.owner_id = v_owner_id
    and private.is_active_profile(dm.user_id)
  limit 1;

  select pwe.user_id
    into v_editor_id
  from public.paper_website_editors pwe
  where pwe.user_id <> v_owner_id
    and private.is_active_profile(pwe.user_id)
  limit 1;

  perform set_config('rc7.owner_id', v_owner_id::text, true);
  perform set_config('rc7.viewer_id', coalesce(v_viewer_id::text, ''), true);
  perform set_config('rc7.editor_id', coalesce(v_editor_id::text, ''), true);
end;
$$;

-- Owner: create, read back, refuse invalid values, update and clear --------------------

do $$
declare
  v_owner_id uuid := current_setting('rc7.owner_id')::uuid;
  v_public_id uuid;
  v_private_id uuid;
  v_row public.external_publications%rowtype;
  v_case record;
begin
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_owner_id, 'role', 'authenticated')::text,
    true
  );
  perform set_config('role', 'authenticated', true);

  v_public_id := public.create_external_publication(
    p_title => 'rc.7 QA public publication',
    p_authors => array['A. Partner'],
    p_publication_year => 2026,
    p_visibility => 'public',
    p_slug => 'rc7-qa-public-publication',
    p_citation => '  Partner, A. (2026). **rc.7 QA**. *QA Journal*, 1-34.  ',
    p_abstract => 'rc.7 QA abstract',
    p_publication_index => 'Scopus',
    p_preprint_url => 'https://example.org/preprint',
    p_github_url => 'https://example.org/code',
    p_dataset_url => 'https://example.org/data'
  );

  v_private_id := public.create_external_publication(
    p_title => 'rc.7 QA private publication',
    p_authors => array['A. Partner'],
    p_publication_year => 2026,
    p_visibility => 'private',
    p_slug => 'rc7-qa-private-publication',
    p_abstract => 'rc.7 QA private abstract'
  );

  -- A call without the new parameters still works.
  perform public.create_external_publication(
    p_title => 'rc.7 QA plain publication',
    p_authors => array['A. Partner'],
    p_publication_year => 2026,
    p_visibility => 'public',
    p_slug => 'rc7-qa-plain-publication'
  );

  select *
    into v_row
  from public.external_publications
  where id = v_public_id;

  if v_row.citation is distinct from 'Partner, A. (2026). **rc.7 QA**. *QA Journal*, 1-34.'
     or v_row.abstract is distinct from 'rc.7 QA abstract'
     or v_row.publication_index is distinct from 'Scopus'
     or v_row.preprint_url is distinct from 'https://example.org/preprint'
     or v_row.github_url is distinct from 'https://example.org/code'
     or v_row.dataset_url is distinct from 'https://example.org/data' then
    raise exception 'The details were not stored as entered and trimmed';
  end if;

  for v_case in
    select *
    from (
      values
        ('publication index', null::text, 'Not an index', null::text, null::text, null::text),
        ('citation length', repeat('x', 2001), null, null, null, null),
        ('preprint link', null, null, 'javascript:alert(1)', null, null),
        ('code link', null, null, null, 'example.org/code', null),
        ('dataset link', null, null, null, null, 'https://exa mple.org')
    ) as cases(label, citation, idx, preprint, code, dataset)
  loop
    begin
      perform public.update_external_publication(
        p_id => v_public_id,
        p_title => 'rc.7 QA public publication',
        p_authors => array['A. Partner'],
        p_publication_year => 2026,
        p_visibility => 'public',
        p_slug => 'rc7-qa-public-publication',
        p_citation => v_case.citation,
        p_publication_index => v_case.idx,
        p_preprint_url => v_case.preprint,
        p_github_url => v_case.code,
        p_dataset_url => v_case.dataset
      );
      raise exception using
        errcode = 'P0001',
        message = 'An invalid value was accepted: ' || v_case.label;
    exception
      when check_violation then
        null;
    end;
  end loop;

  -- A blank value is stored as null, never as an empty string.
  perform public.update_external_publication(
    p_id => v_private_id,
    p_title => 'rc.7 QA private publication',
    p_authors => array['A. Partner'],
    p_publication_year => 2026,
    p_visibility => 'private',
    p_slug => 'rc7-qa-private-publication',
    p_citation => 'rc.7 QA private citation',
    p_abstract => '   '
  );

  select *
    into v_row
  from public.external_publications
  where id = v_private_id;

  if v_row.abstract is not null
     or v_row.citation is distinct from 'rc.7 QA private citation' then
    raise exception 'A blank abstract was not stored as null, or the citation was not updated';
  end if;

  perform set_config('role', 'none', true);
  perform set_config('rc7.public_id', v_public_id::text, true);
  perform set_config('rc7.private_id', v_private_id::text, true);
end;
$$;

-- Audit: the created and updated events carry the new fields --------------------------

do $$
declare
  v_public_id text := current_setting('rc7.public_id');
  v_private_id text := current_setting('rc7.private_id');
begin
  if not exists (
    select 1
    from public.access_audit_log
    where event_type = 'external_publication_created'
      and details ->> 'external_publication_id' = v_public_id
      and details -> 'current' ->> 'publication_index' = 'Scopus'
      and details -> 'current' ->> 'abstract' = 'rc.7 QA abstract'
  ) then
    raise exception 'The created event does not record the details';
  end if;

  if not exists (
    select 1
    from public.access_audit_log
    where event_type = 'external_publication_updated'
      and details ->> 'external_publication_id' = v_private_id
      and details -> 'changed_fields' = '["citation", "abstract"]'::jsonb
      and details -> 'previous' ->> 'abstract' = 'rc.7 QA private abstract'
  ) then
    raise exception 'The updated event does not record the changed details';
  end if;
end;
$$;

-- Unknown signed-in user, and an existing Viewer: no writes ----------------------------

do $$
declare
  v_viewer_id uuid := nullif(current_setting('rc7.viewer_id'), '')::uuid;
  v_public_id uuid := current_setting('rc7.public_id')::uuid;
  v_user_id uuid;
  v_rows bigint;
begin
  foreach v_user_id in array array_remove(
    array[gen_random_uuid(), v_viewer_id],
    null
  ) loop
    perform set_config(
      'request.jwt.claims',
      json_build_object('sub', v_user_id, 'role', 'authenticated')::text,
      true
    );
    perform set_config('role', 'authenticated', true);

    begin
      perform public.update_external_publication(
        p_id => v_public_id,
        p_title => 'rc.7 QA not allowed',
        p_authors => array['A. Partner'],
        p_publication_year => 2026,
        p_abstract => 'not allowed'
      );
      raise exception 'A non-Owner updated the details';
    exception
      when insufficient_privilege then
        null;
    end;

    begin
      update public.external_publications
      set abstract = 'not allowed'
      where id = v_public_id;
      get diagnostics v_rows = row_count;
    exception
      when insufficient_privilege then
        v_rows := 0;
    end;

    if v_rows <> 0 then
      raise exception 'A non-Owner updated the details directly';
    end if;

    begin
      perform public.list_public_external_publication_details();
      raise exception 'A signed-in user can execute the anonymous details RPC';
    exception
      when insufficient_privilege then
        null;
    end;

    perform set_config('role', 'none', true);
  end loop;
end;
$$;

-- Website Editor (if one exists): an edit keeps the Owner's details --------------------

do $$
declare
  v_editor_id uuid := nullif(current_setting('rc7.editor_id'), '')::uuid;
  v_public_id uuid := current_setting('rc7.public_id')::uuid;
  v_row public.external_publications%rowtype;
begin
  if v_editor_id is null then
    return;
  end if;

  update public.external_publications
  set created_by = v_editor_id
  where id = v_public_id;

  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_editor_id, 'role', 'authenticated')::text,
    true
  );
  perform set_config('role', 'authenticated', true);

  perform public.update_my_external_publication(
    v_public_id,
    'rc.7 QA public publication (edited)',
    array['A. Partner'],
    2026
  );

  perform set_config('role', 'none', true);

  select *
    into v_row
  from public.external_publications
  where id = v_public_id;

  if v_row.title is distinct from 'rc.7 QA public publication (edited)' then
    raise exception 'The Website Editor edit was not saved';
  end if;

  if v_row.citation is null
     or v_row.abstract is distinct from 'rc.7 QA abstract'
     or v_row.publication_index is distinct from 'Scopus'
     or v_row.preprint_url is null
     or v_row.github_url is null
     or v_row.dataset_url is null then
    raise exception 'A Website Editor edit changed the Owner details';
  end if;
end;
$$;

-- Anonymous: Public rows only, the same slugs as the library feed ----------------------

do $$
declare
  v_count bigint;
  v_details text[];
  v_library text[];
begin
  perform set_config(
    'request.jwt.claims',
    json_build_object('role', 'anon')::text,
    true
  );
  perform set_config('role', 'anon', true);

  select count(*)
    into v_count
  from public.list_public_external_publication_details()
  where slug = 'rc7-qa-public-publication'
    and abstract = 'rc.7 QA abstract'
    and publication_index = 'Scopus'
    and preprint_url = 'https://example.org/preprint'
    and github_url = 'https://example.org/code'
    and dataset_url = 'https://example.org/data';

  if v_count <> 1 then
    raise exception 'The public details are not returned';
  end if;

  select count(*)
    into v_count
  from public.list_public_external_publication_details()
  where slug = 'rc7-qa-plain-publication'
    and num_nulls(
      citation,
      abstract,
      publication_index,
      preprint_url,
      github_url,
      dataset_url
    ) = 6;

  if v_count <> 1 then
    raise exception 'A Public publication without details is not returned with null fields';
  end if;

  select count(*)
    into v_count
  from public.list_public_external_publication_details()
  where slug = 'rc7-qa-private-publication'
     or citation = 'rc.7 QA private citation';

  if v_count <> 0 then
    raise exception 'A Private publication is in the public details';
  end if;

  select array_agg(slug order by slug)
    into v_details
  from public.list_public_external_publication_details();

  select array_agg(slug order by slug)
    into v_library
  from public.list_public_external_publications();

  if v_details is distinct from v_library then
    raise exception 'The details and the library feed return different slugs';
  end if;

  begin
    select count(*)
      into v_count
    from public.external_publications;
    raise exception 'Anonymous can read the external publications table';
  exception
    when insufficient_privilege then
      null;
  end;

  perform set_config('role', 'none', true);
end;
$$;

-- No old overload is left behind --------------------------------------------------------

do $$
declare
  v_count bigint;
begin
  select count(*)
    into v_count
  from pg_proc p
  join pg_namespace n
    on n.oid = p.pronamespace
  where n.nspname = 'public'
    and p.proname in (
      'create_external_publication',
      'update_external_publication'
    );

  if v_count <> 2 then
    raise exception 'Expected one create and one update function, found % in total', v_count;
  end if;
end;
$$;

-- Anonymous EXECUTE surface ----------------------------------------------------------------

do $$
declare
  v_expected text[] := array[
    'get_public_calendar_settings',
    'get_public_legacy_document',
    'get_public_paper',
    'get_public_project',
    'get_public_signed_document',
    'get_public_signed_document_by_sha256',
    'get_public_software',
    'get_public_teaching_settings',
    'get_public_work_analytics',
    'list_public_availability',
    'list_public_collection_publications',
    'list_public_conference_presentations',
    'list_public_external_publication_details',
    'list_public_external_publications',
    'list_public_paper_milestones',
    'list_public_papers',
    'list_public_planning_allocations',
    'list_public_project_publications',
    'list_public_projects',
    'list_public_software',
    'list_public_teaching'
  ];
  v_actual text[];
begin
  select coalesce(array_agg(p.proname::text order by p.proname), '{}')
    into v_actual
  from pg_proc p
  join pg_namespace n
    on n.oid = p.pronamespace
  where n.nspname = 'public'
    and p.prokind = 'f'
    and p.prorettype <> 'trigger'::regtype
    and has_function_privilege('anon', p.oid, 'EXECUTE');

  if v_actual is distinct from v_expected then
    raise exception 'Anon EXECUTE set differs. Expected %, actual %',
      v_expected,
      v_actual;
  end if;
end;
$$;

select
  'rc.7 external publication details suite passed' as result,
  current_setting('rc7.viewer_id') <> '' as viewer_checked,
  current_setting('rc7.editor_id') <> '' as editor_checked;

rollback;
