-- Winter Spruce rc.7: public details for external publications.
--
-- Publications by other authors can carry the same public details as the
-- Owner's Papers: citation, abstract, publication index, and preprint, code
-- and dataset links. All six are optional and follow the Paper rules.
--
--   * Only the Owner writes them, through create_external_publication and
--     update_external_publication. The Website Editor functions are unchanged,
--     so an editor's edit leaves these fields as they are.
--   * A new RPC, list_public_external_publication_details(), publishes them.
--     The three existing feeds keep their fields, because released clients
--     reject a response with a field they do not know.
--   * The Owner functions gain six optional parameters at the end. The old
--     signatures are dropped, so no ambiguous overload is left behind.

-- 1. Columns and constraints --------------------------------------------------------

alter table public.external_publications
  add column citation text,
  add column abstract text,
  add column publication_index text,
  add column preprint_url text,
  add column github_url text,
  add column dataset_url text;

alter table public.external_publications
  add constraint external_publications_citation_length
  check (
    citation is null
    or char_length(btrim(citation)) between 1 and 2000
  ),
  add constraint external_publications_abstract_not_blank
  check (
    abstract is null
    or char_length(btrim(abstract)) > 0
  );

-- The same values as paper_public_metadata_publication_index_check, in its own
-- statement so that check:public-api can compare the two.
alter table public.external_publications
  add constraint external_publications_publication_index_check
  check (
    publication_index is null
    or publication_index in (
      'WoS-SSCI',
      'Scopus',
      'WoS-ESCI',
      'Book chapter',
      'SciELO/Latindex',
      'Working paper',
      'Preprint',
      'Dataset'
    )
  );

alter table public.external_publications
  add constraint external_publications_preprint_url_format
  check (
    preprint_url is null
    or (
      char_length(preprint_url) <= 2048
      and preprint_url ~* '^https?://[^[:space:]/?#]+([/?#][^[:space:]]*)?$'
    )
  ),
  add constraint external_publications_github_url_format
  check (
    github_url is null
    or (
      char_length(github_url) <= 2048
      and github_url ~* '^https?://[^[:space:]/?#]+([/?#][^[:space:]]*)?$'
    )
  ),
  add constraint external_publications_dataset_url_format
  check (
    dataset_url is null
    or (
      char_length(dataset_url) <= 2048
      and dataset_url ~* '^https?://[^[:space:]/?#]+([/?#][^[:space:]]*)?$'
    )
  );

-- 2. Audit snapshot and diff --------------------------------------------------------

create or replace function private.external_publication_audit_snapshot(
  p_id uuid
)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'title', ep.title,
    'authors', to_jsonb(ep.authors),
    'venue', ep.venue,
    'publication_year', ep.publication_year,
    'published_on', ep.published_on,
    'doi_url', ep.doi_url,
    'publication_url', ep.publication_url,
    'language', ep.language,
    'visibility', ep.visibility,
    'slug', ep.slug,
    'citation', ep.citation,
    'abstract', ep.abstract,
    'publication_index', ep.publication_index,
    'preprint_url', ep.preprint_url,
    'github_url', ep.github_url,
    'dataset_url', ep.dataset_url,
    'project_ids', coalesce(
      (
        select jsonb_agg(pep.project_id order by pep.project_id)
        from public.project_external_publications pep
        where pep.external_publication_id = ep.id
      ),
      '[]'::jsonb
    ),
    'collection_ids', coalesce(
      (
        select jsonb_agg(ci.collection_id order by ci.collection_id)
        from public.external_publication_collection_items ci
        where ci.external_publication_id = ep.id
      ),
      '[]'::jsonb
    ),
    'created_by', ep.created_by
  )
  from public.external_publications ep
  where ep.id = p_id;
$$;

create or replace function private.external_publication_audit_diff(
  p_old jsonb,
  p_new jsonb
)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select jsonb_build_object(
    'changed_fields', coalesce(
      jsonb_agg(f.field order by f.ord),
      '[]'::jsonb
    ),
    'previous', coalesce(
      jsonb_object_agg(f.field, coalesce(p_old -> f.field, 'null'::jsonb)),
      '{}'::jsonb
    )
  )
  from unnest(array[
    'title',
    'authors',
    'venue',
    'publication_year',
    'published_on',
    'doi_url',
    'publication_url',
    'language',
    'visibility',
    'slug',
    'citation',
    'abstract',
    'publication_index',
    'preprint_url',
    'github_url',
    'dataset_url',
    'project_ids',
    'collection_ids'
  ]) with ordinality as f(field, ord)
  where coalesce(p_old -> f.field, 'null'::jsonb)
        is distinct from coalesce(p_new -> f.field, 'null'::jsonb);
$$;

revoke all
  on function private.external_publication_audit_snapshot(uuid)
  from public, anon, authenticated;

revoke all
  on function private.external_publication_audit_diff(jsonb, jsonb)
  from public, anon, authenticated;

-- 3. Owner create ---------------------------------------------------------------------

drop function public.create_external_publication(text, text[], integer, date, text, text, text, text, text, text, uuid[], uuid[]);
drop function public.update_external_publication(uuid, text, text[], integer, date, text, text, text, text, text, text, uuid[], uuid[]);

create function public.create_external_publication(
  p_title text,
  p_authors text[],
  p_publication_year integer,
  p_published_on date default null,
  p_venue text default null,
  p_doi_url text default null,
  p_publication_url text default null,
  p_language text default null,
  p_visibility text default 'private',
  p_slug text default null,
  p_project_ids uuid[] default '{}'::uuid[],
  p_collection_ids uuid[] default '{}'::uuid[],
  p_citation text default null,
  p_abstract text default null,
  p_publication_index text default null,
  p_preprint_url text default null,
  p_github_url text default null,
  p_dataset_url text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner_id uuid := auth.uid();
  v_id uuid;
  v_after jsonb;
begin
  if v_owner_id is null
     or not private.is_dashboard_owner(v_owner_id) then
    raise exception 'Dashboard owner access required'
      using errcode = '42501';
  end if;

  insert into public.external_publications (
    owner_id,
    created_by,
    title,
    authors,
    venue,
    publication_year,
    published_on,
    doi_url,
    publication_url,
    language,
    visibility,
    slug,
    citation,
    abstract,
    publication_index,
    preprint_url,
    github_url,
    dataset_url
  )
  values (
    v_owner_id,
    v_owner_id,
    btrim(coalesce(p_title, '')),
    private.normalise_external_publication_authors(p_authors),
    nullif(btrim(coalesce(p_venue, '')), ''),
    p_publication_year,
    p_published_on,
    nullif(btrim(coalesce(p_doi_url, '')), ''),
    nullif(btrim(coalesce(p_publication_url, '')), ''),
    nullif(btrim(coalesce(p_language, '')), ''),
    coalesce(nullif(btrim(coalesce(p_visibility, '')), ''), 'private'),
    nullif(lower(btrim(coalesce(p_slug, ''))), ''),
    nullif(btrim(coalesce(p_citation, '')), ''),
    nullif(btrim(coalesce(p_abstract, '')), ''),
    nullif(btrim(coalesce(p_publication_index, '')), ''),
    nullif(btrim(coalesce(p_preprint_url, '')), ''),
    nullif(btrim(coalesce(p_github_url, '')), ''),
    nullif(btrim(coalesce(p_dataset_url, '')), '')
  )
  returning id into v_id;

  perform private.set_external_publication_projects(
    v_owner_id,
    v_id,
    p_project_ids
  );

  perform private.set_external_publication_collections(
    v_owner_id,
    v_id,
    p_collection_ids
  );

  v_after := private.external_publication_audit_snapshot(v_id);

  perform private.record_access_event(
    v_owner_id,
    'external_publication_created',
    null,
    null,
    null,
    jsonb_build_object(
      'subject_label', private.access_subject_label(v_owner_id),
      'external_publication_id', v_id,
      'title', v_after ->> 'title',
      'published', v_after ->> 'visibility' = 'public',
      'by_owner', true,
      'current', v_after - 'created_by'
    )
  );

  return v_id;
end;
$$;

-- 4. Owner update (also used by Approve and publish) --------------------------------

create function public.update_external_publication(
  p_id uuid,
  p_title text,
  p_authors text[],
  p_publication_year integer,
  p_published_on date default null,
  p_venue text default null,
  p_doi_url text default null,
  p_publication_url text default null,
  p_language text default null,
  p_visibility text default 'private',
  p_slug text default null,
  p_project_ids uuid[] default '{}'::uuid[],
  p_collection_ids uuid[] default '{}'::uuid[],
  p_citation text default null,
  p_abstract text default null,
  p_publication_index text default null,
  p_preprint_url text default null,
  p_github_url text default null,
  p_dataset_url text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner_id uuid := auth.uid();
  v_before jsonb;
  v_after jsonb;
  v_diff jsonb;
  v_created_by uuid;
begin
  if v_owner_id is null
     or not private.is_dashboard_owner(v_owner_id) then
    raise exception 'Dashboard owner access required'
      using errcode = '42501';
  end if;

  perform 1
  from public.external_publications ep
  where ep.id = p_id
    and ep.owner_id = v_owner_id
  for update;

  if not found then
    raise exception 'External publication not found'
      using errcode = 'P0002';
  end if;

  v_before := private.external_publication_audit_snapshot(p_id);

  -- Any Owner save, including Approve and publish, clears the editor flag.
  -- Every field is replaced, so callers must send the details they keep.
  update public.external_publications
  set
    title = btrim(coalesce(p_title, '')),
    authors = private.normalise_external_publication_authors(p_authors),
    venue = nullif(btrim(coalesce(p_venue, '')), ''),
    publication_year = p_publication_year,
    published_on = p_published_on,
    doi_url = nullif(btrim(coalesce(p_doi_url, '')), ''),
    publication_url = nullif(btrim(coalesce(p_publication_url, '')), ''),
    language = nullif(btrim(coalesce(p_language, '')), ''),
    visibility = coalesce(nullif(btrim(coalesce(p_visibility, '')), ''), 'private'),
    slug = nullif(lower(btrim(coalesce(p_slug, ''))), ''),
    citation = nullif(btrim(coalesce(p_citation, '')), ''),
    abstract = nullif(btrim(coalesce(p_abstract, '')), ''),
    publication_index = nullif(btrim(coalesce(p_publication_index, '')), ''),
    preprint_url = nullif(btrim(coalesce(p_preprint_url, '')), ''),
    github_url = nullif(btrim(coalesce(p_github_url, '')), ''),
    dataset_url = nullif(btrim(coalesce(p_dataset_url, '')), ''),
    editor_edited_at = null
  where id = p_id
    and owner_id = v_owner_id;

  perform private.set_external_publication_projects(
    v_owner_id,
    p_id,
    p_project_ids
  );

  perform private.set_external_publication_collections(
    v_owner_id,
    p_id,
    p_collection_ids
  );

  v_after := private.external_publication_audit_snapshot(p_id);
  v_diff := private.external_publication_audit_diff(v_before, v_after);

  if jsonb_array_length(v_diff -> 'changed_fields') > 0 then
    v_created_by := (v_after ->> 'created_by')::uuid;

    perform private.record_access_event(
      v_owner_id,
      case
        when v_before ->> 'visibility' = 'private'
         and v_after ->> 'visibility' = 'public'
          then 'external_publication_published'
        else 'external_publication_updated'
      end,
      case
        when v_created_by is distinct from v_owner_id
          then v_created_by
      end,
      null,
      null,
      jsonb_build_object(
        'subject_label', private.access_subject_label(
          coalesce(
            nullif(v_created_by, v_owner_id),
            v_owner_id
          )
        ),
        'external_publication_id', p_id,
        'title', v_after ->> 'title',
        'published', v_after ->> 'visibility' = 'public',
        'by_owner', true
      ) || v_diff
    );
  end if;

  return p_id;
end;
$$;

revoke all
  on function public.create_external_publication(text, text[], integer, date, text, text, text, text, text, text, uuid[], uuid[], text, text, text, text, text, text)
  from public, anon;

revoke all
  on function public.update_external_publication(uuid, text, text[], integer, date, text, text, text, text, text, text, uuid[], uuid[], text, text, text, text, text, text)
  from public, anon;

grant execute
  on function public.create_external_publication(text, text[], integer, date, text, text, text, text, text, text, uuid[], uuid[], text, text, text, text, text, text)
  to authenticated;

grant execute
  on function public.update_external_publication(uuid, text, text[], integer, date, text, text, text, text, text, text, uuid[], uuid[], text, text, text, text, text, text)
  to authenticated;

-- 5. Public details ---------------------------------------------------------------------

create function public.list_public_external_publication_details()
returns table (
  slug text,
  citation text,
  abstract text,
  publication_index text,
  preprint_url text,
  github_url text,
  dataset_url text
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    ep.slug,
    ep.citation,
    ep.abstract,
    ep.publication_index,
    ep.preprint_url,
    ep.github_url,
    ep.dataset_url
  from public.external_publications ep
  where ep.visibility = 'public'
    and ep.slug is not null
  order by ep.slug;
$$;

comment on function public.list_public_external_publication_details() is
  'Anonymous-safe citation, abstract, index and resource links of Public external publications, keyed by the slug in list_public_external_publications().';

revoke all
  on function public.list_public_external_publication_details()
  from public, anon, authenticated;

grant execute
  on function public.list_public_external_publication_details()
  to anon, service_role;

notify pgrst, 'reload schema';
