# Research Dashboard Architecture

## Administrative system of record

Research Dashboard is the canonical administrative source for the structured academic records it manages: papers, projects, conference presentations, teaching portfolio data, Software Ecosystem records, the document registry, owner-level Calendar settings, work logs, planning data, permissions, and related internal workflow metadata.

Authenticated Dashboard modules may read and write the underlying Supabase tables according to the application permission model.

`supabase/migrations` starts on 24 August 2026 and records every change since then. Fifteen tables are older and have no migration that creates them: `papers`, `authors`, `paper_authors`, `paper_links`, `paper_history`, `paper_milestones`, `paper_members`, `citation_snapshots`, `conference_presentations`, `activity_labels`, `daily_logs`, `work_sessions`, `planning_periods`, `planning_allocations` and `profiles`. The migrations alone therefore cannot rebuild the database: a full rebuild starts from a backup.

### Access roles

Row Level Security policies and `SECURITY DEFINER` RPC checks in `supabase/migrations` enforce three roles; the application's page and action guards (`lib/auth/dashboard-access.ts`, `lib/supabase/proxy.ts`) mirror them for convenience only.

Without a session, only `/login`, `/auth/*`, `/release-notes`, `/api`, `/robots.txt` and `/sitemap.xml` load; every other path redirects to `/login`. Search engines may list only `/api`: the root layout sets `noindex, nofollow`, the `/api` page overrides it with `index, follow` and a canonical URL, `app/robots.ts` allows crawling so those tags can be read, and `app/sitemap.ts` lists `/api` alone. `next.config.ts` sends the security headers (CSP `frame-ancestors 'none'` with `base-uri` and `object-src`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`) on every response, and state-changing route handlers (sign-out, backup dispatch) accept only same-origin requests.

- **Owner** (`dashboard_members.role = 'owner'`) has full read and write access.
- **Viewer** (`dashboard_members.role = 'viewer'`) has Dashboard-wide read-only access.
- **Website Editor** is paper-scoped through `paper_website_editors` and has no Dashboard membership or table access. Website Editors work only at `/website`, `/account` and `/onboarding`, through dedicated RPCs: they read their assigned Papers, edit only the citation and publication index of those Papers (`update_paper_website_content`), and add and edit their own external publication suggestions (`create_my_external_publication`, `update_my_external_publication`), which stay Private until the Owner approves and publishes them. Slug, visibility, collections and Project links stay Owner-only; editors may delete a suggestion only while it awaits review, and may have at most 20 suggestions awaiting review at a time. Every editor write, and every Owner change to an external publication (create, edit, publish, delete, with the changed fields and previous values), is recorded in the Owner-only access audit log.

The Coauthor role used before rc.4 is retired: assignments were converted to Website Editor assignments, and the collaborator write policies were replaced with Owner-only policies.

### Source-backed Planning

Biweekly Planning is a derived view rather than the canonical store for new commitments. Its authoritative sources are:

- capacity-bearing planned Paper Milestones for research;
- Conference records marked for personal attendance, with optional trip buffers;
- recurring Teaching Portfolio planning months and committed days per week;
- exact dated blocked events for Winter holiday, Summer holiday, Administrative, and Sick periods.

Conference and dated blocked-event commitments use inclusive calendar dates, including weekends, and split automatically across half-month Planning periods. Multiple presentation records for the same conference event (same event name, short name, start date, and end date) are grouped into one attendance/trip commitment so presenting more than once at one conference does not double-count capacity. Teaching converts 0/1/2 committed days per week to 0/2/4 committed days in every active half-month. Exact dated overlaps between genuinely distinct commitments remain additive and are surfaced as overlapping commitments instead of being silently deduplicated.

Per-period FlowSavvy/Calendar state for Conference, Teaching and dated blocked-event sources is stored separately from the source records. Source scheduling changes reset that state. Historical manual Planning allocations remain available as legacy records for continuity but are no longer the authoring model for new blocked commitments.

Period load, the commitment cards and the Annual timeline show work still to be done, so completed milestones leave them. The planned figures of "Planned vs actual" and of the Dashboard's yearly analytics keep the days of completed milestones, in the half-month of their target date (`lib/planning/planned-days.ts`). The Dashboard's yearly Blocked planned figure adds the same derived commitments as Planning to the legacy records.

The Annual timeline is a derived navigation view over the same half-month periods. Its calendar colours reuse the Period load classification based on total committed days: Open = 0, Light = 1–5, Moderate = 6–10, Full = 11–15, and Overcommitted = 16+. Changing years preserves the selected month and half-month; individual calendar dates navigate to the corresponding fortnight.

## Backup operations

Research Dashboard provides a protected `/backups` operations view for Research Dashboard, Supervision Portal, and Household Finances. The private `bgonzalezbustamante/apps-backups` repository remains the backup system of record and owns backup creation, encrypted release storage, retention, pruning, and recovery procedures.

The Dashboard keeps one typed server-side application registry containing the allow-listed workflow filename, tag prefix, display label, and weekly UTC schedule for each application. GitHub Releases provide the latest successful backup timestamp, encrypted `.tar.gz.age` archive size, and private release link. GitHub Actions workflow runs are queried separately so a newer failed/cancelled attempt is not hidden by an older successful release.

Backup health uses four states:

- **Healthy**: a successful backup exists and is no more than eight days old;
- **Running**: the latest workflow attempt is queued or in progress;
- **Attention**: no successful release exists, or a failed/cancelled attempt is newer than the latest successful release;
- **Stale**: the latest successful backup is more than eight days old.

Manual dispatch is exposed only through the authenticated server-side `POST /api/backups/[app]/run` endpoint. The application key is validated against the registry, the caller must have editable Dashboard access, the request must be same-origin, and dispatch is rejected while that application's workflow already has a queued or in-progress run. The endpoint dispatches only the configured workflow on `main`, polls the private Actions API briefly until the new manual run is discovered and progresses beyond queued where possible, revalidates `/backups`, and returns only a small operational response.

All GitHub API requests execute server-side using `APPS_BACKUPS_GITHUB_TOKEN`. The intended credential is a fine-grained token restricted to `bgonzalezbustamante/apps-backups` with Actions read/write and Contents read permissions. The token, source Supabase credentials, age private key, and backup archive bytes never pass to the browser.

The first integration is deliberately status/operations-only. Research Dashboard does not download, decrypt, restore, delete, or prune backups. Retention remains 12 recent releases plus 12 monthly anchors, with protected milestone tags retained by `apps-backups`.

## Public Academic API

The public machine interface is intentionally narrower than the administrative data model.

```text
Research Dashboard / Supabase
          │
          │ curated anonymous-safe RPCs
          ▼
Academic Website / Academic CV Studio / other approved public consumers
```

The human-readable documentation surface is:

```text
https://dashboard.bgonzalezbustamante.com/api
```

It is branded **Academic API** and currently documents **Public RPC v1**.

The `/api` page does not introduce a parallel REST service. Public consumers continue to call the curated Supabase RPC functions directly through the Data API with a publishable key.

## Public RPC v1

The current publicly callable function surface is (with explicit Paper-title disclosure for milestone records):

- `list_public_papers()`
- `get_public_paper(text)`
- `list_public_projects()`
- `get_public_project(text)`
- `list_public_conference_presentations()`
- `list_public_teaching()`
- `get_public_teaching_settings()`
- `get_public_calendar_settings()`
- `list_public_software()`
- `get_public_software(text)`
- `get_public_work_analytics(year)`
- `list_public_availability(year)`
- `list_public_paper_milestones()`
- `list_public_planning_allocations()`
- `list_public_project_publications()`
- `list_public_external_publications()`
- `list_public_external_publication_details()`
- `list_public_collection_publications()`
- `get_public_signed_document(text)`
- `get_public_signed_document_by_sha256(text)`
- `get_public_legacy_document(text)`

The milestones endpoint deliberately publishes milestone titles and the full titles of associated Papers, including otherwise private Papers, while concealing private Paper slugs, IDs and notes. The planning-allocation endpoint lists stored manual/legacy allocations and fortnight dates rather than all source-backed Planning commitments. Consumers must avoid counting legacy allocations marked as superseded alongside milestone commitments.

The canonical field lists and controlled vocabularies used by the documentation live in:

```text
lib/academic-api-contract.json
```

The producer-side repository check:

```bash
npm run check:public-api
```

compares that manifest against the latest function and constraint definitions in `supabase/migrations`. This remains the authoritative static producer check.

## Reference client and validation layers

A portable consumer-side reference implementation lives in:

```text
packages/academic-api-client/
```

It is deliberately isolated from authenticated Dashboard data access. Dashboard pages continue to use the internal Supabase/admin access paths; the reference client represents an external anonymous consumer.

The client has no runtime dependency on Supabase. It accepts a minimal transport exposing `rpc()`, so a normal public Supabase client can be supplied by a downstream application.

Contract metadata for RPC names, fields, parameters, and controlled vocabularies is generated from `lib/academic-api-contract.json`. The handwritten client code adds semantic rules that the manifest does not currently encode, such as nullability, valid dates, HTTP(S) URLs, numeric bounds, date-range relationships, controlled-value membership, array uniqueness, and complete calendar-year work analytics.

The architecture therefore has three complementary checks:

1. **Static producer contract: `npm run check:public-api`**  
   Verifies the manifest against migration/function definitions, controlled database vocabularies, and forbidden-field boundaries. It also replays EXECUTE grants per function signature: `anon` may execute exactly the manifest RPCs, and `authenticated` exactly the allow-list in `scripts/check-public-api.mjs`, so a new function needs an explicit decision for both roles.

2. **Client/schema compatibility: `npm run check:academic-api-client`**  
   Verifies generated client metadata against the manifest, compiles the canonical TypeScript types/reference client, and runs strict runtime-validator regression tests.

3. **Live response validation: `npm run check:public-api:live`**  
   Calls the real anonymous-safe RPCs with the publishable key, validates responses through the same reference-client parsers available to downstream consumers, and separately confirms that anonymous direct table access remains blocked.

Work-analytics validation follows the strict rules first exercised in `weekly-penguin-timeline`: requested-year equality, real ISO calendar dates, unique daily rows, non-negative integer daily metrics, and complete 365/366-day coverage.

Software validation enforces the controlled category, development-stage, status, and repository-visibility vocabularies, valid HTTP(S) URLs, valid lifecycle years with `end_year >= start_year` when both exist, and the privacy invariant that a Private repository cannot return a public `repository_url`. Availability validation is also strict: the requested year is bounded, ranges must use real ISO dates clipped to that year, `start_date <= end_date`, types must match the controlled public vocabulary, duplicate identical ranges are rejected, and generic unavailable ranges may not disclose an underlying sickness label.

External and project publication validation checks slug format and uniqueness, unique Project and collection slugs per row, a publication date that falls in the publication year, HTTP(S) URLs, the controlled language and authorship vocabularies, and, in the live check, that each public Project's `own` rows equal its `publication_slugs`, that every `external` row matches the external feed, that external slugs and titles never collide with `list_public_papers()`, and that no row references a non-public Project. Collection publication validation adds a slug check on `collection_slug` and uniqueness of each publication within a collection; the live check also requires every `own` row to be a public Paper and every collection of a Public external publication to list it. External publication details are checked for unique slugs, non-blank text, HTTP(S) URLs and the publication-index vocabulary; the static check requires the Paper and external publication index constraints to hold the same values, and the live check requires the details and the external feed to return the same slugs.

These layers complement one another. The reference client does not replace `lib/academic-api-contract.json`, the producer-side migration checks, or the Supabase RPC transport.

## Privacy and access model

The public API follows a least-privilege boundary:

- anonymous consumers have `EXECUTE` access only to the deliberate Public RPC surface;
- anonymous consumers do not receive direct `SELECT` access to the underlying Dashboard tables;
- public clients use a Supabase publishable key;
- secret/service-role credentials are never part of the public interface;
- anonymous access is read-only;
- private workflow, ownership, access-control, planning, raw activity, notes, internal identifiers, and other Dashboard-only metadata are excluded unless a field is explicitly admitted to a Public RPC.

Resource-specific boundaries are documented on `/api` and encoded in the API contract manifest.

### Publications

Only papers explicitly marked public with a public slug appear in the **publication list/detail RPCs**. A separate, intentionally broader milestone RPC publishes milestone dates, status, FlowSavvy state, milestone title and the full associated Paper title, including for otherwise private Papers. Private Paper slugs, internal IDs, notes, revision/submission history, Overleaf links, raw citation history and private author metadata remain unavailable through that RPC.

Only the latest stored Google Scholar citation snapshot is exposed, as a count and capture date. Snapshot IDs, historical snapshots, citation source metadata, and other citation sources remain private.

### External publications

External publications are publications by other authors that the Owner curates for the Academic Website and related sites. They live in their own tables (`external_publications` and its collection and Project link tables), so they never appear in `list_public_papers()`, `get_public_paper()`, Planning, analytics or Hours.

`list_public_external_publications()` returns only Public rows. Each Public row must carry a unique, stable slug, enforced by a check constraint and a unique index. A row exposes its bibliographic fields, DOI and publication URLs (absolute HTTP(S) with a host and no whitespace, the same database rule that applies to Paper links, conference presentation URLs and Software URLs since rc.5), language, the slugs of related public Projects and the slugs of its collections. Collections let each consuming site filter its own selection; their slugs become public once a collection holds a Public publication, while collection names and descriptions stay private. Internal IDs, `created_by`, editor flags and audit details are never exposed, and Website Editor suggestions remain invisible until the Owner publishes them.

Since rc.7, `list_public_external_publication_details()` returns the optional public details of the same rows, keyed by `slug`: citation, abstract, publication index, and preprint, code and dataset links, under the rules the Owner's own Papers follow. Only the Owner writes them, and a Website Editor's edit leaves them as they are. They have their own operation because the reference client rejects a response with a field it does not know, so adding fields to an existing feed would break every site on an earlier client.

### Collection publications

Since rc.6, collections can also hold the Owner's own Papers. `paper_collection_items` links a Paper to a collection; a trigger requires both to belong to the same Owner, Dashboard members can read the links, and only the Owner writes them, through `set_paper_collections()` from the Paper's Website settings. A Paper's collections are independent of its visibility, but only Public Papers with a slug reach a feed.

`list_public_collection_publications()` lists, for each collection, its Public Papers (`authorship = own`, matching `list_public_papers()` by slug) and its Public external publications (`authorship = external`, matching `list_public_external_publications()` by slug and `collection_slugs`), each with a `publication_slug`. A publication appears once per collection it belongs to. It is the recommended feed for sites that select publications by collection; the external feed and its `collection_slugs` are unchanged.

### Projects

Only explicitly public projects appear in the project list/detail contracts. Associated publications are represented only by slugs of papers that are themselves public.

`list_public_project_publications()` lists, for each public Project, its own Public Papers (`authorship = own`, matching the Project's `publication_slugs`) and its Public external publications (`authorship = external`, matching `list_public_external_publications()` by slug), each with a `publication_slug`. Activity-label relationships, tracked project hours, owner/internal IDs, and private paper associations remain unavailable.

### Conference presentations

The current conference RPC has no per-record visibility flag: it returns the curated public presentation shape for every stored conference presentation. Public fields now include `personal_attendance` and `involves_trip`, allowing consumers to distinguish records personally attended by the profile owner from presentations delivered only by collaborators. A trip may be true only when personal attendance is true.

Private notes, internal owner IDs, presentation IDs, and the optional internal paper relationship are excluded.

### Teaching Portfolio

Only teaching portfolio items marked public are returned. Public portfolio fields include the controlled Teaching Role, academic levels, period/current state, cumulative teaching/student counts, and optional image filename. Activity labels, tracked hours, session counts, owner metadata, and internal IDs remain private.

`get_public_teaching_settings()` separately exposes the single owner-level `teaching_season_active` boolean. The underlying Teaching settings row, owner identifier, and timestamps remain private, and the season flag does not change per-course visibility or Planning months.

### Catholic Calendar settings

The signed-in Dashboard Home resolves the current Europe/Amsterdam civil date through the reusable `@bgonzalezbustamante/catholic-calendar` package and renders the package's fixed two-item composed display. The calendar engine remains external to Research Dashboard; this repository stores only the supporting icon assets used to render the package's semantic icon names.

`get_public_calendar_settings()` exposes two owner-level booleans for the Academic Website: `catholic_calendar_active` enables or disables the Website's Calendar integration, while `stress_test_active` asks the Website to substitute a deliberately long composed display for layout testing. The controls are independent and neither controls whether the composed Calendar display appears for signed-in Dashboard users.

The underlying `calendar_settings` row, owner identifier, and timestamps remain private and direct anonymous table access is blocked.

### Software Ecosystem

Software Ecosystem is the canonical administrative registry for software, applications and reusable tools maintained through Research Dashboard. Operational metadata includes category, current version, development stage, status, repository visibility and URLs, start/end year, Featured state, and a separate public-exposure control.

`list_public_software()` and `get_public_software(slug)` return only profiles explicitly marked Public. Repository visibility is deliberately independent from profile exposure: a software profile may be Public while its repository remains Private. In that case the public contract reports `repository_visibility = private` but forces `repository_url = null`. Internal software/owner IDs, public-exposure metadata, timestamps, and private repository URLs remain unavailable anonymously.

### Document registry

The document registry backs the verification site at verify.bgonzalezbustamante.com. `signed_documents` holds documents issued and signed with the signing tool (code, title, issue time, SHA-256 of the final PDF, registered or revoked); `legacy_documents` holds the historical records first published at `bgonzalezbustamante.com/validation/docs/`. Both tables are readable by the Owner only, Viewers included out, and are written only through Owner RPCs that record access audit events. Record contents are entered on the Documents page and never appear in migrations or other committed files. The signing tool hands a manifest to that page as `/documents#register=<base64url UTF-8 JSON>`: the fragment is read in the browser by `readRegistrationFragment()` (`lib/documents/manifest.ts`) and submitted, after the Owner confirms, to the same `registerSignedDocument` action as the upload form. The format is shared with the signing tool and pinned by `tests/documents/registration-link.test.mjs`.

`get_public_signed_document(code)` and `get_public_legacy_document(slug)` return one record for a caller that already has the code or slug, and no row otherwise. `get_public_signed_document_by_sha256(hash)` returns the same record for a caller that holds the PDF itself: the verification site hashes the file in the visitor's browser and sends only the hash. A unique index on `signed_documents(sha256)` registers each PDF at most once, so a hash identifies at most one document. There is deliberately no listing operation, so the registry cannot be browsed or enumerated anonymously. A revoked document keeps its record, with the revocation time and the Owner's public note; only test records that were never issued are removed. Internal IDs, owner metadata and timestamps other than the registration and revocation times remain private.

### Work analytics

The public analytics RPC returns yearly aggregate measures plus daily net working minutes and daily coffee counts. The coffee average covers only days with work sessions, as the Dashboard's own figure does. Raw sessions, session start/end times, activity labels, locations, paper relationships, owner metadata, and internal identifiers remain private.

### Availability

`list_public_availability(year)` is a narrow public projection for timeline consumers. It exposes only conference trips, Winter holidays and Summer holidays. Conference trips use the same effective dates as Planning: one day before the conference through one day after it. Sick periods are not published in any form since rc.7. Before that they appeared as generic `unavailable` ranges; the type stays in the vocabulary as a reserved value, so existing clients need no change, and `check:public-api` fails if the function returns it again. Administrative commitments, notes, source IDs, owner metadata, and per-period Calendar state remain private.

Repeated presentation records for the same conference event produce one public trip range. If distinct source events nevertheless project to the same public type/date/label range, the public availability response returns that range only once. The availability RPC is deliberately separate from work analytics: availability describes scheduled/public-safe date states, while work analytics describes observed work and coffee data.

## Controlled vocabularies

Controlled public values are part of the API contract. Downstream consumers must use the canonical values rather than extending them independently.

Public RPC v1 currently constrains:

- Publication index
- Paper language
- Project role
- Project status
- Conference presentation type
- Teaching role
- Teaching level
- Software category
- Software development stage
- Software status
- Repository visibility
- Public availability type
- Publication authorship (`own`, `external`)
- Signed document status (`registered`, `revoked`)
- Historical fingerprint algorithm (`unconfirmed-32-hex`)

The exact values are maintained in the database constraints and mirrored in `lib/academic-api-contract.json`; `npm run check:public-api` fails if they drift.

## Consumers

The authoritative list is `consumers` in `lib/academic-api-contract.json`. Each entry records the RPCs the consumer calls, a `status` of `active` or `planned`, and an optional public `url`; private repositories are listed without one, so `/api` never links to a page visitors cannot open. `npm run check:public-api` validates the entries.

Active consumers:

- [Academic Website](https://github.com/bgonzalezbustamante/academic-website): runtime supabase-js with ISR.
- Academic CV Studio (private): client-side fetch, run locally.
- [Weekly Penguin Timeline](https://github.com/bgonzalezbustamante/weekly-penguin-timeline): runtime supabase-js.
- Academic Signature Studio (private): runtime supabase-js.
- [Document verification site](https://verify.bgonzalezbustamante.com): server-side reference client with uncached lookups, so a revocation shows at once.

Planned consumers of the publication feeds, from rc.5: the OBPEX, SUDAKAS, Empiria Lab and Carla Cisternas websites, and the organisation site template that several of them are built from. They select their publications by collection through `list_public_collection_publications()`, which since rc.6 includes the Owner's own Papers, and SUDAKAS and OBPEX also by Project.

These repositories consume the public interface but are not runtime dependencies of Research Dashboard. Changes they need are proposed to them, not made from here.

### Recommended integration

New consumers use the published reference client, `@bgonzalezbustamante/academic-api-client`, with its dependency-free `createFetchTransport()` and the site's Supabase URL and publishable key. Sites built on Next.js fetch at request time with incremental static regeneration (`{ next: { revalidate } }` on the transport and a matching route `revalidate`), so a change in the Dashboard reaches them within the revalidation window without a rebuild or a deploy hook. Responses are validated before use, and a site that receives an invalid payload hides the section or keeps its last good render rather than showing unvalidated data. Research Dashboard triggers no downstream builds.


## Documentation responsibilities

To reduce documentation drift:

- `/api` and `lib/academic-api-contract.json` define the public data contract and controlled values;
- `packages/academic-api-client/` provides the portable consumer-side TypeScript types, runtime validators, and reference client;
- this file documents architecture, privacy boundaries, validation layers, and versioning;
- `CHANGELOG.md` records detailed implementation history;
- Release Notes provide a short, non-technical summary of each release;
- `README.md` provides project orientation and development commands.

## Versioning

Public RPC v1 is a lightweight compatibility label, not a separate deployment or URL namespace.

A change that adds, removes, renames, or changes the meaning of a public RPC field or controlled value should:

1. update the Supabase migration/function definition;
2. update `lib/academic-api-contract.json`;
3. regenerate the reference-client contract metadata with `npm run generate:academic-api-client`;
4. pass `npm run check:public-api` and `npm run check:academic-api-client`;
5. pass `npm run check:public-api:live` when the live public environment is available;
6. update `/api` automatically through the shared manifest and any explanatory client documentation as needed;
7. be recorded in `CHANGELOG.md` and the appropriate release notes;
8. be propagated deliberately to downstream consumers.

A conventional REST façade or URL-versioned API may be introduced later if there is a concrete need. It is not part of Public RPC v1.
