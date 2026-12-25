# CHANGELOG

## v1.0.0-rc.7 "Winter Spruce" (in development)

### Summary

- Started `v1.0.0-rc.7 "Winter Spruce"`: a milestone's committed days can be any whole number from 1 to 15.
- Publications by other authors can carry the same public details as the Owner's Papers, and sites read them through a new Academic API operation.
- Forms keep what was typed when a save is refused or the connection drops.
- Sick periods are no longer published, and the public coffee average covers only days with work.
- A second review of the whole Dashboard fixed double saves, lost or overwritten details, planned figures that left commitments out, and one-click deletes.

### Code changes

`Milestone committed days`

- Migration `20261130145456_allow_any_milestone_committed_days.sql` widens `paper_milestones_committed_days_check` from 5, 10 or 15 to any whole number from 1 to 15 (or null). Stored rows are unaffected; the target-date and FlowSavvy rules are unchanged.
- The Add and Edit milestone forms on the Paper page take a number from 1 to 15 instead of a 5/10/15 choice; a blank field still means no planning allocation. The server action now reports a value outside that range instead of silently dropping the allocation.
- The `list_public_paper_milestones()` manifest note now says committed days are a whole number from 1 to 15, matching `list_public_planning_allocations()`. Field names and types are unchanged.
- `@bgonzalezbustamante/academic-api-client` `0.5.0-beta.1` accepts any milestone `committed_days` from 1 to 15 and still rejects 0 and values above 15. Earlier betas reject milestones outside 5, 10 or 15; no listed consumer reads the milestone feed.

`Dashboard research pipeline`

- Weekly signals now has three KPIs: Gross workload, Coffee and Overdue milestones. The overdue KPI keeps the count, the oldest overdue milestone and links to the papers concerned.
- Removed the Current planning period card; the Planning page remains the place for period capacity. Its data loading went with it. The yearly analytics further down the page still read planning data.
- The Research pipeline card now sits directly under Weekly signals. A stage strip counts non-archived papers in Writing / reframing, Review / revision, VOR typesetting and Standby, with the Papers page's labels and colours, and links to the matching Papers filter.
- Each paper's next milestone shows a deadline cue ("in 5 days", "due today" or "3 days overdue" in orange), then its committed days and whether it is in FlowSavvy/Calendar. The selection and order of the top ten are unchanged.

`Planning FlowSavvy toggles`

- On Planning commitment cards, the FlowSavvy/Calendar status line is now the control: the Owner clicks "☐ In FlowSavvy/Calendar" to tick it, or the ticked line to untick it. The separate green and amber "Mark added" / "Mark not added" buttons are gone. A milestone-backed card can be partly added: it keeps its status line as a summary and is ticked per milestone.
- Each milestone row on a milestone-backed card has a small ☐/☑ toggle in place of its button.
- The toggles carry `aria-pressed` and a hover title. Viewers see the same status as plain text: `PlanningWorkspace` now takes `canEdit` from `requireDashboardAccess()`. The server actions are unchanged.

`Audit fixes`

- The date an author was added and the date an Hours label was merged use the Europe/Amsterdam calendar. The server's UTC date could show the previous day.
- Added error and not-found pages in the Dashboard's style. When a page cannot be loaded, the menu stays, the page can be retried, and only a reference code is shown, never the technical message. A Paper that does not exist and an unknown address have their own pages.
- The Dashboard loads only the current week of logs and sessions for Weekly signals; the rest of the month was needed by the removed planning card. The Author Directory and the Papers list page through authors, which would have been cut off without notice at 1,000 rows.
- Redirects made while a session is being renewed keep the renewed session cookies.
- Added 15 tests for the Planning and Hours calculations (`npm run test:planning`, also in the Verify workflow): half-month splits, year ends, leap days, trips, Teaching, milestones, overlaps, and week and month limits.
- Buttons use their intended text size and weight. A rule in `app/globals.css`, outside Tailwind's layers, had made all button text 16px. Form fields keep 16px, because iPhones zoom in on smaller fields.
- On phones, the Research pipeline keeps a divider between its two halves, and header buttons no longer touch or overlap what follows on the Dashboard, Papers, Authors, Paper and Activity relationships pages.
- Migration `20261222113747_tidy_indexes_and_editor_policy.sql` drops a duplicate index on conference presentations and evaluates the signed-in user once per query in the Website Editor assignments policy. Who can see which rows does not change.
- Migration `20261222113847_remove_paper_notes.sql` removes the empty Paper Notes table, whose screen was removed in rc.6, and its use in the three account-deletion functions. It stops if the table holds any row. The `delete-dashboard-account` Edge Function no longer returns a note count. The new `supabase/tests/rc7_cleanup_policies.sql` covers account deletion and the policy with synthetic accounts.

`Saves and deletes`

- A submit button switches off while its form is saving. A double click used to save twice.
- Deleting a presentation, project, software item, teaching item, dated event, legacy allocation, external publication, collection or editor suggestion takes two steps, as in the rest of the Dashboard, and so does revoking a signed document. They share `components/ui/confirm-action.tsx`.
- The dates of "Add dated blocked event" follow the selected Planning period. They used to stay on the period opened first.
- Approve and publish starts from the slug, collections and Projects already saved on the publication, instead of dropping them.
- The Owner's Website settings, the Website Editor's citation form and the editors' own publications refuse a save when the content changed after the page was opened, so neither side overwrites the other's newer text.
- Saves that dropped a value now explain why they stop: an End year together with Still teaching, FlowSavvy/Calendar without committed days, and dates that do not exist or fall outside 1900 to 2100 (`lib/validation/date.ts`, also the limits of the 19 date fields). A wrong date used to be dropped or replaced by today.
- A conference with several presentations is ticked in FlowSavvy/Calendar only while every one of them is.
- Adding a work session starts with no activity selected. Repeated spaces in an author's name no longer create a second author. Hours labels that were merged into another can no longer be linked to Projects or Teaching.

`Forms keep their text`

- The Paper, Project, Teaching, Conference, Software, external publication and work-session forms keep every field when a save is refused, and show the reason next to the button. A refusal used to rebuild the page and empty the form; on a Paper, a second try could then save the old status.
- If the connection drops, or the server gives no answer, the form says so and keeps the text. It used to show the error page.
- The forms share `components/ui/action-form.tsx`. Their server actions return a `FormResult` (`lib/validation/form-result.ts`) instead of redirecting with an error. Successful saves and deletes work as before.
- In Hours, saving a session or coffees, and deleting a session, keep the selected day, week, month or year view.

`Planned and coffee figures`

- Blocked planned, in the Dashboard's yearly analytics, counts attended conferences, Teaching and dated events as well as legacy blocked days, like Planning.
- Research planned, there and in Planning's Planned vs actual, keeps the days of completed milestones. Period load, the cards and the Annual timeline are unchanged.
- Coffees per working day leaves out coffees on days without work sessions. The yearly total still counts them.
- Papers requiring attention that share a milestone date, or have none, follow status and then last update. The tie-break was documented but never ran for papers sharing a date.
- Added tests for the planned figures, the attention order, dates and paper text (`npm run test:papers`, also in the Verify workflow).

`Public availability and coffee average`

- Migration `20261225000146_refine_public_availability_and_coffee_average.sql` recreates two public functions. `list_public_availability()` returns only conference trips and holidays: sick periods used to appear as generic `unavailable` ranges. `get_public_work_analytics()` leaves coffees on days without work sessions out of the average, like the Dashboard. Daily coffee counts, signatures, fields and grants do not change, and no table or row is touched.
- `unavailable` stays in the availability vocabulary as a reserved value, so the published client and the sites that read the feed need no change. `check:public-api` fails if the function returns a reserved value.
- The new `supabase/tests/rc7_public_figures_policies.sql` covers both functions as an anonymous visitor, with synthetic records dated 2001.

`Pages and messages`

- The filters of Papers, Projects, Teaching, Conferences and Authors, and Go to date in Hours, follow the page after Reset, Previous or Next. Today in Hours opens the current day even if the page was loaded the day before.
- Projects lists linked external publications for the Owner too. An invalid Paper address shows the not-found page. On phones, the Annual timeline heading keeps a readable width, and its days name the load of their period as well as colouring it. The fields of Edit dated event have labels.
- Clear messages for a merge into a name that is taken, a new major activity for a label linked to Teaching, a course image name with an uppercase extension, and an account deletion that stops half way.
- The sign-in, email-change, password-reset and invitation pages show fixed messages only. They used to show text taken from the address.
- In paper text, names such as `run_model_v2` and amounts such as "$5 million to $8 million" stay as typed, and Greek letters with a subscript are recognised.
- The Access page and the Viewer banner name every module a Viewer can open.

`External publication details`

- Migration `20261217085912_add_external_publication_details.sql` adds six optional fields to external publications: citation (up to 2,000 characters), abstract, publication index, and preprint, code and dataset links. They follow the rules of the Owner's Papers, enforced by check constraints.
- The Owner fills them in on the Other papers tab, under Public details. Approve and publish keeps them, the Access audit trail records them, and Website Editors neither see nor change them. `create_external_publication()` and `update_external_publication()` gain six optional parameters; their earlier signatures are dropped.
- Added `list_public_external_publication_details()` to Public RPC v1 (twenty-one operations). It returns the slug and the six fields of every Public external publication. The existing feeds are unchanged, because earlier clients reject a field they do not know.
- `check:public-api` expects the new operation and requires both publication-index constraints to hold the same values; live, it requires the details and the external feed to return the same slugs. The new `supabase/tests/rc7_external_publication_details_policies.sql` covers privacy, validation, roles and auditing.
- `@bgonzalezbustamante/academic-api-client` `0.6.0-beta.1` adds `listPublicExternalPublicationDetails()`, `parsePublicExternalPublicationDetailsList()` and the `PublicExternalPublicationDetails` type. Tests: 39, up from 37.

`Maintenance`

- `@bgonzalezbustamante/catholic-calendar` 0.2.0-beta.1 (from 0.1.0-beta.2), which adds Mary, Untier of Knots on 28 September. Every icon it can return from 2026 to 2028 has its image.
- Removed 35 penguin images from an earlier set of names (10 MB) that no page used.
- The `/api` page names the current release instead of rc.4. The README lists every check, and the reference client README counts twenty-one operations.
- ARCHITECTURE explains that the oldest tables predate the recorded migrations, so a full rebuild starts from a backup.
- Development type definitions: `@types/react` 19.3.3 (supersedes Dependabot #78) and `@types/node` 22.20.7. Dependabot, CodeQL and secret-scanning alerts were at zero and `npm audit` reported no vulnerabilities on 30 Nov.
- `cross-spawn` 7.1.2 (from 7.0.6, lockfile only) for the critical advisory GHSA-ghv9-86vm-4v8m (command injection on Windows when spawning batch files), published 1 Dec. It is a development-only dependency of ESLint; `npm audit` now reports no vulnerabilities, development tooling included.
- `minimatch` 11.0.12 (from 11.0.9, lockfile only) for the low advisory GHSA-3924-r96c-gp9w (Dependabot alert #2), published 4 Dec. It is a development-only dependency of typescript-eslint; `npm audit` reports no vulnerabilities, development tooling included.
- Next.js and `eslint-config-next` 16.5.2 (from 16.4.6) for the eight Next.js advisories published 15 Dec (five high, three moderate), which affect 16.0.0 to 16.5.1. Most need a setup the Dashboard does not use; the font advisory (GHSA-ccxq-p9j9-rxm5) concerns `next/font/google`, which the Dashboard uses at build time. No application code changed.
- `semver` 7.8.6 and 6.3.2 (from 7.8.5 and 6.3.1, lockfile only) for the moderate advisory GHSA-rfgr-cjwv-66j6, published 15 Dec. One copy reaches production through `sharp`. `npm audit` reports no vulnerabilities, development tooling included.
- `@supabase/supabase-js` 2.120.1 (from 2.119.2), `@types/node` 22.20.8 and `@types/react` 19.3.4 (supersedes Dependabot #86). With the new client, a malformed session token leads to the login page instead of a server error.

## v1.0.0-rc.6 "Steady Orchard"

Released 24 Nov 2026.

### Summary

- Started `v1.0.0-rc.6 "Steady Orchard"` as a maintenance release: routine dependency updates, Catholic Calendar 0.1.0-beta.2, the development-only `minimatch` advisory, safer links in paper text, security headers and documentation corrections.
- The Owner's own Papers can join collections, so the sites that select publications by collection show them alongside other people's papers.
- The Dashboard becomes the registry for signed documents and for the historical document records, which the verification site (verify.bgonzalezbustamante.com) reads one at a time through Public RPC v1, by code, slug or PDF hash.
- A review of the whole Dashboard led to a database hardening migration, security headers and same-origin checks, Edge Function hardening, correctness fixes for dates, session queries and partial saves, and a signature-level check of who may execute each RPC.
- The work was merged in eight pull requests between 7 and 24 Nov 2026 (#68 to #70 and #72 to #76, without tags) so each piece went live as soon as it was ready; this release closes rc.6.
- `npm audit` reports no vulnerabilities, development tooling included, and the full-history Gitleaks scan covered 848 commits with no leaks found.

### Code changes

`Own Papers in collections`

- Added `paper_collection_items` (migration `20261107191338_add_paper_collections.sql`): a Paper can belong to any of the Owner's collections. A trigger requires the collection and the Paper to share an Owner, Dashboard members can read the links under RLS, and only the Owner writes them, through the new `set_paper_collections(uuid, uuid[])` RPC. The migration was prechecked, rehearsed in a rolled-back transaction and applied with `db push`; the new `supabase/tests/rc6_collection_policies.sql` (no test accounts needed) and `check:public-api:live` then passed against production.
- Added `list_public_collection_publications()` to Public RPC v1 (seventeen operations). For each collection it lists the Owner's Public Papers with a slug (`authorship = own`) and Public external publications (`authorship = external`), with the same fields as `list_public_project_publications()` and `collection_slug` in place of `project_slug`. Existing feeds are unchanged.
- The Paper page's Website settings now include the collection checkboxes, with a note that only Public papers with a slug appear in collection feeds; Viewers see the selected collections. A failed collection update is reported separately from the Website settings.
- Each collection on the Other papers tab now lists the Owner's own Papers in it, with their Public and Private counts, and names the collection feed and `filterCollectionPublications()` as the way sites show it.
- The manifest adds the `collection-publications` resource, and the planned OBPEX, SUDAKAS, Empiria Lab and Carla Cisternas websites and the organisation site template now list the collection feed in place of the external feed. `check:public-api` expects the new RPC, treats `paper_collection_items` as row-free for anonymous callers and, live, checks own rows against `list_public_papers()`, external rows against the external feed and uniqueness within each collection.
- `@bgonzalezbustamante/academic-api-client` `0.2.0-beta.1` adds `listPublicCollectionPublications()`, `parsePublicCollectionPublicationList()`, the `PublicCollectionPublication` type and `filterCollectionPublications()`. The Project and collection parsers share their row rules. Tests: 30, up from 26.

`Audit fixes`

- Hours per Paper and citation totals no longer stop at 1000 rows. The Data API returns at most 1000 rows per request without an error, and the Papers list, each Paper page and the Home cross-module analytics read work sessions, citation snapshots and the Papers list's history with no paging or date range. With 269 worked days in 2026, the sessions linked to Papers were at or past that limit. A new `selectAllRows()` helper (`lib/supabase/select-all-rows.ts`) reads those queries in 1000-row pages with a stable order, as the Hours page already did.
- Editing a Paper no longer deletes links the edit form cannot show. `update_paper_with_details` replaces every link, and the form edits seven types with one "DOI / publication" field, so an `other` link, or a legacy `doi` link next to a `publication` link, was lost on the next save. `updatePaper` now re-sends those links unchanged. A lone `doi` link is still shown in the DOI / publication field and saved from there.
- The citation snapshot history resets its edit and delete forms for each snapshot. Values typed into "Edit snapshot" were kept when paging, while the hidden snapshot ID changed, so saving could overwrite another snapshot.

`Search indexing`

- Only the public Academic API page (`/api`) may appear in search results. The root layout now sets `robots: noindex, nofollow` and a `metadataBase`; `/api` overrides it with `index, follow` and a canonical URL. Before, `/login`, `/release-notes` and `/api` carried no robots tag, and `/robots.txt` redirected to `/login`, so crawlers saw no rules.
- Added `app/robots.ts` (crawling allowed, so the `noindex` tags can be read; a `Disallow` would let a bare URL be listed) and `app/sitemap.ts` (only `/api`). `lib/supabase/proxy.ts` treats `/robots.txt` and `/sitemap.xml` as public paths. Private pages already redirected anonymous visitors to `/login`.

`Document registry`

- Added `signed_documents` and `legacy_documents` (migration `20261124103453_add_document_registry.sql`). A signed document has a 32-character code, title, issue time, the SHA-256 of its final PDF and a status (`registered` or `revoked`, with the revocation time and an optional public note). A historical record keeps the slug, title, original issue text with its UTC offset, 32-character fingerprint and original `/validation/docs/` address of the validation pages published from 2022 to 2024. Only the Owner can read either table; Viewers cannot.
- Writes go only through four Owner RPCs: `register_signed_document`, `revoke_signed_document`, `remove_signed_document` (for test records that were never issued) and `import_legacy_documents` (up to 100 records, updated in place by slug). Each records an access audit event (`document_registered`, `document_revoked`, `document_removed`, `legacy_documents_imported`), shown on the Access page.
- Added `get_public_signed_document(text)` and `get_public_legacy_document(text)` to Public RPC v1 (nineteen operations). Each returns one record for a known code or slug and no row otherwise; there is no listing, so codes and slugs cannot be enumerated. The `document-status` vocabulary follows the `signed_documents_status_check` constraint.
- New Owner page, Documents (owner utility navigation): register a signed document from its signing-tool manifest (file or pasted JSON; the QR address must be `https://verify.bgonzalezbustamante.com/?id=<code>`), revoke with a public note, remove a test record after confirming it was never issued, and import the historical records from the signing tool's legacy file or the verification site's former registry file. Record contents are entered there, never committed.
- The manifest adds the `documents` resource and the verification site as a consumer. `check:public-api` expects the two RPCs, treats both tables as private for anonymous callers and, live, checks that unknown codes and slugs return no row. The new `supabase/tests/rc6_document_policies.sql` (rolled back, no test accounts needed) covers the Owner RPCs, the audit events, unknown users, Viewers, anonymous lookups and the anonymous EXECUTE set.
- `@bgonzalezbustamante/academic-api-client` `0.3.0-beta.1` adds `getPublicSignedDocument()`, `getPublicLegacyDocument()`, their parsers and the `PublicSignedDocument` and `PublicLegacyDocument` types. Tests: 35, up from 30.

- One-click registration from the signing tool. Its "Register on the Dashboard" button opens `/documents#register=<payload>`, with the manifest as base64url UTF-8 JSON in the fragment, which browsers never send to the server. The Documents page reads it in the browser (`readRegistrationFragment()` in `lib/documents/manifest.ts`, at most 8,000 characters), shows the title, code, issue time, SHA-256 and QR address, and submits the manifest text to the same `registerSignedDocument` action as the upload form, which validates it again; Dismiss clears the fragment. A damaged link or a manifest the form would reject shows its error instead. The file and paste form stay as the fallback. The new `npm run test:documents` (4 tests, `node:test`) checks the exact link the signing tool's own test produces, a non-ASCII title, damaged and oversized links and the manifest checks; the Verify workflow runs it on Node 22 and 24. Server actions, RPCs and the contract are unchanged.

`Signed-document lookup by PDF hash`

- Added `get_public_signed_document_by_sha256(text)` to Public RPC v1 (twenty operations, migration `20261124115048_add_signed_document_hash_lookup.sql`) for the verification site's PDF check: the visitor's browser hashes the PDF and sends only the hash. It returns the same fields as `get_public_signed_document(text)` for a known hash and no row for an unknown or malformed one, with no listing.
- A unique index on `signed_documents(sha256)` registers each PDF at most once. `register_signed_document` now rejects a second registration of the same PDF with "This PDF is already registered", which the Documents page shows.
- The manifest lists the new operation for the verification site. `check:public-api` expects it and, live, checks that an unknown hash returns no row. `supabase/tests/rc6_document_policies.sql` covers the anonymous lookup, unknown and malformed hashes, and the duplicate-PDF rejection.
- `@bgonzalezbustamante/academic-api-client` `0.4.0-beta.1` adds `getPublicSignedDocumentBySha256()`, which normalises the hash, throws for a malformed one before any request, and checks that a returned record carries the requested hash, plus `parsePublicSignedDocumentBySha256Response()`. Tests: 37, up from 35.

`Reference client versioning`

- The reference client README states its beta numbering (each release takes the next minor with `-beta.1`) and that it follows the Dashboard's policy from release candidates on. No published version changes.

`Database hardening`

- Migration `20261124122508_harden_privileges_and_access_checks.sql`, prechecked, rehearsed in a rolled-back transaction and applied with `db push`; the new `supabase/tests/rc6_hardening_policies.sql` (rolled back, no test accounts needed) and `check:public-api:live` then passed against production. No public RPC changes its signature or fields.
- `anon` keeps no table privileges on `dashboard_members` and `location_labels` (the precheck showed none on any public table in production; the revoke records it in the schema history). `authenticated` loses `TRUNCATE`, `REFERENCES` and `TRIGGER` on `planning_blocked_events`, `planning_source_period_states`, `teaching_settings`, `software_items`, `software_public_metadata` and `calendar_settings`.
- Six `private` functions lose their PUBLIC `EXECUTE` grant; the four that RLS policies call keep it for `authenticated`. `get_public_work_analytics` is anon-only again, and the trigger functions `normalise_location_label_default` and `handle_updated_at` lose `anon` and `authenticated` `EXECUTE`, which triggers do not need.
- Dropped the superseded 14-argument `create_teaching_with_details` and 15-argument `update_teaching_with_details` overloads.
- `can_view_author` and `shares_paper_with_profile` require active profiles and no longer list the retired coauthor role. `rename_managed_profile` only renames an active account that no other Owner or dashboard uses, and `finalize_managed_account_deletion` repeats the deletion plan's "used by another dashboard" check.
- The year checks in `get_public_work_analytics` and `list_public_availability` use the Europe/Amsterdam date instead of the server's UTC date.

`Security fixes`

- Sign-out (`app/auth/signout/route.ts`) requires a same-origin `Origin` header, as the backups route already did; a form on another site gets 403.
- The invite page only accepts session tokens from a link with `type=invite`; recovery or magic-link tokens no longer start onboarding there.
- Backups: the allow-list lookup uses `Object.hasOwn`, so names such as `constructor` are rejected, and every GitHub status before completion (`requested`, `waiting`, `pending`, `queued`, `in_progress`) counts as a running backup, so Run cannot dispatch a duplicate. Backup tests: 6, up from 5.
- Security headers on every response: CSP `base-uri 'self'; frame-ancestors 'none'; object-src 'none'`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin` and `Permissions-Policy`; `X-Powered-By` is no longer sent.
- Edge Functions: `npm:@supabase/server` is pinned to 1.9.2; the existing-account check escapes `%`, `_` and `\` so its case-insensitive email match is exact; error responses carry generic text and details go to the function log.
- Links in paper text become anchors only for URLs that parse as `http:` or `https:` (CodeQL alert 1).
- `supabase/config.toml` sets `enable_signup = false`, matching production.

`Correctness fixes`

- Date-only values (stored as `YYYY-MM-DD` and built with `Date.UTC`) are formatted with `timeZone: 'UTC'` in 25 formatters across 18 files. Before, client components such as the Planning workspace, the Planning year calendar and the citation snapshot history followed the browser's time zone, so a browser west of UTC could show the previous day or month.
- The blocked-event fallback period uses the Europe/Amsterdam date, like the rest of Planning, instead of the server's UTC date.
- The Hours year view, the Home page and its cross-module analytics, and Planning select work sessions by the daily-log date range through a `daily_logs!inner` join instead of sending every daily-log ID in the request URL (about 370 IDs for a year). The Home page query also pages past the Data API's 1000-row limit with `selectAllRows()`.
- The onboarding page reports failed membership, Website Editor and profile lookups instead of treating them as "no access yet".
- Partial saves say what happened: a new Paper whose language could not be saved, and a Paper edit whose other changes were saved without the language, both return to the edit form with a message; an account name saved in the Dashboard but not in the sign-in account says so.
- Deleting a collection checks that a row was deleted and reports a collection that was not found.
- Removed code nothing used: the manual allocation actions `createPlanningAllocation` and `updatePlanningAllocation` with their helpers, and the retired Paper Notes actions and section (`note-actions.ts`, `notes-section.tsx`). Stored notes are untouched.

`Maintenance`

- Updated `next` and `eslint-config-next` to 16.4.6 (bug fixes; no advisory affected 16.4.5), `react` and `react-dom` to 19.3.1, `@supabase/supabase-js` to 2.119.2, `@supabase/ssr` to 0.12.7, Tailwind CSS to 4.3.5, `@types/react` and `@types/react-dom` to 19.3.0 and `@types/node` to 22, matching the CI Node versions. This replaces Dependabot pull requests #64 and #71.
- Updated `@bgonzalezbustamante/catholic-calendar` to 0.1.0-beta.2. The Home labels were checked on sample dates (Advent, Immaculate Conception, Christmas, Ash Wednesday, Easter, Pentecost), and every icon it can return from 2026 to 2028 has its image in `public/catholic-calendar/`.
- Cleared the development-only `minimatch` advisory (GHSA-g3hv-75wg-m249) without an override: `typescript-eslint` 8.73.0 and later depend on the fixed `minimatch` ^11.0.1, and the lockfile now resolves 8.74.0 within the range `eslint-config-next` allows. `npm audit` reports no vulnerabilities, development tools included.
- `check:public-api` now replays EXECUTE grants per function signature, so each overload is tracked on its own, and checks `authenticated` EXECUTE against an allow-list of the 39 Dashboard RPCs in `scripts/check-public-api.mjs`. A new public function left executable by signed-in users, or an allow-listed one revoked, fails the check. `supabase/tests/rc5_access_policies.sql` is marked as superseded by the rc.6 suites.
- The rc.5 entry below describes the downstream repositories in plain words instead of naming private repositories.

## v1.0.0-rc.5 "Ancient Glacier"

Released 7 Nov 2026.

### Summary

- Started `v1.0.0-rc.5 "Ancient Glacier"` to help downstream sites adopt the rc.4 publication feeds: a publishable Academic API client with a dependency-free fetch transport and collection helpers, an accurate consumer list, and ready-to-apply integration briefs for OBPEX, SUDAKAS, Empiria Lab, the organisation site template and Carla Cisternas' future website.
- Planned follow-ups from the rc.4 audit: database URL rules for older link fields, a cap on pending Website Editor suggestions, an audit trail for the Owner's own publication changes, tooling upgrades and full-width page text.

### Code changes

`Downstream adoption`

- Published the reference client to npm as `@bgonzalezbustamante/academic-api-client` `0.1.0-beta.1` (MIT, `beta` tag; as the first release it is also `latest`). An install from the registry validated the live production feeds. It builds to `packages/academic-api-client/dist` through `npm run build:academic-api-client:package` and `prepack`, and ships only `dist`, the README and the licence. The existing check build and `check:academic-api-client` are unchanged.
- Added `createFetchTransport()`, a dependency-free transport that POSTs to the Data API's `/rest/v1/rpc/<name>` with the publishable key and passes fetch options through, including Next.js `{ next: { revalidate } }` for ISR. It rejects non-HTTP(S) URLs, missing keys and invalid RPC names, and reports PostgREST and network errors as RPC errors. A supabase-js client remains a valid transport.
- Added pure helpers for consuming sites: `filterExternalPublicationsByCollection()`, `filterProjectPublications()` and `sortPublicationsByDate()`, with 6 new tests (26 in total). A packed tarball was installed in a scratch project and validated the live production feeds.
- Rewrote the client README for npm users: install, quick start, Next.js ISR on Netlify, collections and Project publications, failing closed on validation errors, and the package versioning policy.
- Corrected the manifest's consumer list against each repository's code. The Academic Website also uses the Software, Teaching settings and availability RPCs, the Weekly Penguin Timeline also uses conference presentations and Teaching settings, and Academic Signature Studio is added. Consumers now carry `status` (`active` or `planned`) and an optional `url`. The OBPEX, SUDAKAS, Empiria Lab and Carla Cisternas websites and the organisation site template are listed as planned consumers of the publication feeds. `check:public-api` validates both fields, and `/api` marks planned consumers and names private repositories without a link, which also fixes a link to the private Academic CV Studio repository that visitors could not open.
- Each collection on the Other papers tab now shows its Public and Private item counts and the client call a site uses to show it.
- ARCHITECTURE.md now documents the consumer list, the planned publication consumers and the recommended integration: the published client, `createFetchTransport()` and ISR, with no downstream build triggers.
- Wrote ready-to-apply handoff briefs, outside this repository, for the organisation site template (an optional feed keyed by `publicationsCollection`), the Empiria Lab, SUDAKAS and OBPEX websites and Carla Cisternas' future site, plus a shared adapter whose code was typechecked against the packed package. Sibling repositories are changed in their own sessions.

`Safeguards from the rc.4 review`

- Added database URL rules to the older link fields: `paper_links.url`, `conference_presentations.url` and the Software `repository_url`, `production_url` and `documentation_url` must be absolute HTTP(S) URLs with a host, no whitespace and at most 2,048 characters (`20261106145429_constrain_legacy_link_urls.sql`). Paper links feed the public Paper RPCs, and before rc.4 Coauthors could insert them directly. Each constraint is added `not valid` and then validated against existing rows. The Paper, Project, Conference, Software and external publication forms now share one validator, `lib/validation/url.ts`, with the same rule.
- Capped pending Website Editor suggestions at 20 per editor (`20261106145430_cap_pending_editor_suggestions.sql`). Published entries do not count, a per-editor advisory lock prevents concurrent submissions from passing the count together, and the limit raises SQLSTATE 53400. `/website/publications` shows how many suggestions await review and replaces the form with a notice at the limit.
- The Owner's own external publication changes are now audited (`20261106145431_audit_owner_external_publication_changes.sql`): `external_publication_created`, `external_publication_published` (a Private publication made Public, including Approve and publish), `external_publication_updated` with `changed_fields` and `previous` values covering visibility, slug, Projects and collections, and `external_publication_deleted` with the deleted values. A save that changes nothing records no event. The Access audit trail labels the new events and lists which fields each edit changed, for Owner and Website Editor edits alike.
- Renamed the rolled-back SQL suite to `supabase/tests/rc5_access_policies.sql` and added checks for the link URL rules, the suggestion cap and the Owner audit trail.

`Tooling`

- Upgraded `next` and `eslint-config-next` to 16.4.5. `npm audit --omit=dev` still reports 0 vulnerabilities, and the moderate development-only `minimatch` advisory remains blocked upstream: the latest `@typescript-eslint/typescript-estree` still requires `minimatch ^10`.
- Moved the migration route to Supabase CLI 3.0.0 after verifying it against production with read-only commands. In 3.0.0, `db push` targets the local database unless given `--remote` (`--linked` is a deprecated alias), so production pushes now use `npx supabase@3.0.0 db push --remote`, which also names the target project and environment before acting. `supabase/config.toml` now uses `auth.email.enabled` and `auth.sms.enabled` instead of the deprecated `enable_signup` keys.
- `npm audit --omit=dev` reported 0 production vulnerabilities, and the full-history Gitleaks scan covered 820 commits (approximately 3.36 MB) with no leaks found.
- Adopted the security setup of the sibling repositories (academic-website, catholic-calendar, weekly-penguin-timeline):
  - Dependabot alerts, Dependabot security updates, secret scanning and push protection are now enabled.
  - `.github/dependabot.yml` schedules weekly npm updates (at most 2 open pull requests, minor and patch updates grouped, majors left for planned releases, security fixes grouped into one pull request) and monthly GitHub Actions updates. Every Dependabot commit carries `[skip netlify]`.
  - The Verify workflow now runs with read-only `contents` permission, cancels superseded runs, times out after 15 minutes and tests Node 22 and 24. It pins `actions/checkout` v7.0.1 and `actions/setup-node` v7.1.0 to commit SHAs and npm to 11.21.0, gates on `npm audit --omit=dev --audit-level=high`, and typechecks with `tsc --noEmit`.
- After the settings were enabled, Dependabot reported one alert, the development-only `minimatch` advisory (GHSA-g3hv-75wg-m249, moderate). Its fix, 11.0.1, needs a major version that `typescript-eslint` does not yet allow. Secret scanning reported none. A review against the GitHub Advisory Database found no advisory affecting Next.js 16.4.5, React 19.2.8, the Supabase clients, Tailwind CSS or the pinned GitHub Actions.
- The three rc.5 migrations were prechecked (no existing link broke the new rule), rehearsed in a rolled-back transaction and applied with `db push`. `supabase/tests/rc5_access_policies.sql` then passed against production, `check:public-api:live` passed, and migration history matches the repository (88/88).

`Layout`

- Page descriptions, card introductions, item summaries and empty-state messages now use the full width of the content column. `PageHeader` no longer caps its description at `max-w-3xl`, so its rc.4 `wide` option is removed. The public `/api` and release-notes pages now use the same `max-w-7xl` column as the Dashboard instead of `max-w-5xl`. Sign-in and onboarding cards, form inputs and Papers table columns keep their deliberate widths.

## v1.0.0-rc.4 "Velvet Torch"

Released 6 Nov 2026.

### Summary

- Started `v1.0.0-rc.4 "Velvet Torch"` to replace Coauthor access with a restricted Website Editor role.
- Added an Other papers library of curated external publications, with stable public slugs, collections for consuming sites, optional Project links, Website Editor suggestions with an Owner approval step, and two new Public RPC v1 feeds.
- Hardened the release with stricter publication input constraints, stale-save protection, server-side Owner checks across the older Dashboard actions, and a fix to the staged Coauthor retirement.
- Replaced the horizontal Oxford wordmark with an affiliation strip: the Oxford square mark used as the Dashboard favicon, the Academic Website's affiliation marks, Empiria Lab and OBPEX.

### Code changes

`Access redesign: Website Editor`

- Replaced the paper-scoped Coauthor role with a restricted **Website Editor** role. Papers are treated in two categories. For the Owner's own Papers, Website Editors see only their assigned Papers, with read-only title, authors, abstract and Website status, and can edit only the citation and publication index. Title, authors, abstract, visibility, public slug, Featured and the Key highlight remain Owner-only. For other people's papers, Website Editors can submit external publications for review (see Other people's papers).
- Added the `paper_website_editors` assignment table. No existing Paper, Dashboard or profile policy references it, so an assignment grants nothing beyond four dedicated Paper RPCs and the editor publication RPCs described under Other people's papers: `list_my_website_editor_papers()`, `get_website_editor_paper(uuid)`, `update_paper_website_content(uuid, text, text)` (citation and publication index only, re-checking the assignment and refusing archived Papers) and the Owner-only `set_website_editor_paper_assignments(uuid, uuid[])`. All four are closed to anonymous callers.
- Added `website_editor_granted`, `website_editor_revoked` and `website_content_updated` audit events; Website content edits by colleagues now appear in the Access audit trail.
- Added a dedicated full-width Website area for editors at `/website`, `/website/[paperId]` and `/website/publications`, with a minimal navigation shell and a "Website Editor" badge. The citation inputs are shared with the Owner's Website card through `WebsiteCitationFields` and `readPaperWebsiteCitation()`; the Key highlight inputs (`WebsiteHighlightFields`, `readPaperWebsiteHighlight()`) appear only in the Owner's card.
- Fixed the staged Coauthor retirement before release: `resolve_author_for_paper` and `can_use_author_for_paper` still called the Coauthor helper `can_collaborate_paper`, which the retirement drops, so they are now redefined to Owner-only checks first, and the release-window file carries a read-only precheck listing every function body that still references a dropped helper.
- Confined accounts without Dashboard membership to `/website`, `/account` and `/onboarding` in the request proxy, and added server-side Dashboard guards to the Papers list and Paper workspaces, which previously relied on database policies alone.
- Converted existing Coauthor assignments to Website Editor assignments, recorded with a `coauthor_conversion` audit source. Invitations, onboarding, account cards, account deletion and the Access summary now use Website Editor assignments.
- Removed the Coauthor title and collaboration editor, the Coauthor paper shortcut and their server actions; Paper notes are Owner-only.
- Staged the retirement of Coauthor access: the additive migration keeps the rc.3 app working, while `20261106132331_retire_coauthor_access.sql` replaces every collaborator write policy with an Owner-only policy, removes Coauthor rows, functions and the Coauthor field guard, and switches invitations to Website Editor only. It was held in `supabase/release-window/` and applied in the rc.4 release window, after a backup and a read-only precheck of every function and policy that still referenced a Coauthor helper.
- Added `supabase/tests/rc4_access_policies.sql`, a rolled-back SQL suite that impersonates QA accounts to verify Website Editor isolation, Viewer read-only access and the anonymous function and table surface.

`Other people's papers`

- Added a library of other people's papers (external publications): publications by other authors that the Owner curates for the Academic Website and other sites that use the Academic API, related to his research Projects only sometimes. They live in their own tables (`external_publications`, `project_external_publications`, `external_publication_collections`, `external_publication_collection_items`), so Papers views, workflow statuses, Planning, analytics, Google Scholar citations, Hours and the existing Paper RPCs never see them.
- Papers now has two tabs: **My papers** (the default, unchanged) and **Other papers** at `/papers/others`, where the Owner manages external publications and their collections; Viewers can read them.
- External publications record title, authors, venue, publication year, an optional date in that year, DOI and publication URLs, language, a Private/Public visibility (Private by default) and a stable public slug that is required when Public. They can belong to Owner-defined **collections** (name, private description and public slug) that consuming sites filter by, and optionally to related Projects. The Owner manages them through `create_external_publication`, `update_external_publication` and `delete_external_publication`; collections use Owner-only RLS.
- Website Editors can suggest external publications at `/website/publications` through `list_my_external_publications`, `create_my_external_publication`, `update_my_external_publication` and `delete_my_external_publication`. Suggestions are always Private, with no slug, collections or Projects. Editors can edit the bibliographic fields of their own publications at any time; once published, an edit goes live immediately, is audited, and flags the entry as "Edited by … since approval" on the Other papers tab (`external_publications.editor_edited_at`) until the Owner next saves it. Slug, visibility, collections and Projects stay Owner-only, and editors can delete a publication only while it is awaiting review. The Owner reviews them on the Other papers tab, where they show who added them and sort first as "Awaiting review" with an **Approve and publish** panel: a suggested slug (built from the title and year, editable), collection and optional Project choices, and one action that publishes the suggestion through `update_external_publication`. Rejecting a suggestion is a delete. Submissions, edits and deletions appear in the Access audit trail (`external_publication_submitted`, `_updated`, `_deleted`).
- The Projects page lists each Project's linked external publications, linking to their entries on the Other papers tab.
- Added two Public RPC v1 operations, for 16 in total:
  - `list_public_external_publications()` returns every Public external publication with its slug, bibliographic fields, public `project_slugs` and `collection_slugs`.
  - `list_public_project_publications()` returns, for each Public Project, its own Public Papers (`authorship = own`) and its Public external publications (`authorship = external`), each with `publication_slug`.
  Existing RPC shapes are unchanged, and external publications never appear in `list_public_papers()` or `get_public_paper()`.
- Added the `publication-authorship` controlled vocabulary, the `project-publications` and `external-publications` manifest resources, and reference-client `listPublicProjectPublications()` and `listPublicExternalPublications()` methods with strict validation (slug format and uniqueness, unique Project and collection slugs, year and date agreement, URL and language rules) and regression tests.
- Added live compatibility checks: each Public Project's `own` rows must equal its `publication_slugs`; every `external` project row must match the external feed by slug and Project; external slugs and titles never collide with `list_public_papers()`; external rows reference only public Projects; and the new tables stay closed to anonymous callers.

`Branding`

- Replaced the horizontal Oxford wordmark (`components/oxford-logo.tsx`, `public/branding/oxford-logo.svg`) with an affiliation strip, `components/institution-strip.tsx`. It starts with the University of Oxford square mark used as the Dashboard favicon, then mirrors the Academic Website's header marks (Leiden University, Universidad Diego Portales and the Oxford Computational Political Science Group), followed by Empiria Lab and OBPEX. The marks are 128 px square WebP files in `public/branding/`, shown in grayscale until hover, in a `header` size for the Dashboard, release notes and `/api` headers and an `auth` size for sign-in, onboarding and access pages. `NOTICE` now lists them as third-party branding excluded from the MIT licence.

`Pre-release hardening`

- Tightened the external publication link constraints: DOI and publication URLs must be absolute HTTP(S) URLs with a host and no whitespace, matching the Project URL rule, and each author name must be 1–300 characters (`external_publications_author_length`). The forms check the same rules before saving.
- Website Editor edits now record `changed_fields` and the `previous` values in the `external_publication_updated` audit event, so the Owner can see what a live edit changed after the "Edited since approval" flag is cleared. A save that changes nothing no longer raises the flag.
- Approve and publish and the Owner's save on the Other papers tab now refuse to overwrite a publication that changed since the page was opened (for example, a Website Editor's edit made in the meantime), so the Owner never publishes text he has not reviewed.
- Added server-side Owner checks to the Hours, Planning and Paper (details, citations, history and Milestones) actions, and a Dashboard guard to the Planning page. These writes were already blocked by database policies; the app now rejects other signed-in accounts before reaching them.
- The request proxy now matches its public `/login` and `/auth` paths by whole path segment, so a future route such as `/authors` cannot become public by accident.
- Fixed the staged Coauthor retirement: Author profile linking now considers Website Editor assignments as well as the Owner's own Papers, since it previously matched only Coauthor membership rows that the retirement removes. The release-window precheck also lists policies that still reference a dropped helper.
- Corrected the Access page and invitation form, which still said Website Editors could edit the Key highlight.
- Updated the development lint toolchain (`typescript-eslint` 8.72.1 and `zod` 4.6.7) to clear a high-severity development-only advisory; production dependencies were unaffected.

### Security and validation

- `npm audit --omit=dev` reported 0 production vulnerabilities. The remaining moderate `minimatch` advisory is development-only, through `eslint-config-next`, and is left in place rather than applying npm's breaking forced downgrade.
- The full-history Gitleaks scan covered 804 commits (approximately 3.26 MB) with no leaks found.
- `npm run lint`, `npx tsc --noEmit`, `npm run check:public-api` (16 anonymous RPCs, no anonymous table grants), `npm run check:academic-api-client` (20 tests), `npm run check:backups` (5 tests) and `npm run build` passed, and `npm run check:public-api:live` passed against production after every rc.4 migration.
- `supabase/tests/rc4_access_policies.sql` passed against production after the hardening migration and again after the Coauthor retirement, each time inside a rolled-back transaction. The retirement was also rehearsed in full inside a rolled-back transaction before `db push`, and production migration history matches the repository (85/85).
- A pre-release audit of the database, the app access layer and the documentation found no critical or high-severity issues; its findings are fixed under Pre-release hardening or recorded as rc.5 follow-ups.

## v1.0.0-rc.3 "Bold Ridge"

Released 3 Nov 2026.

### Summary

- Started `v1.0.0-rc.3 "Bold Ridge"` with a reusable Catholic Calendar integration on the Dashboard Home.
- Added compact Owner controls for enabling the Catholic Calendar on the Academic Website and independently stress-testing long Calendar displays.
- Refined Papers status summaries and citation-history navigation, and added safer long-term management for Hours activity and location labels.
- Added public milestone and planning-allocation feeds to the Academic API, and search, filtering and pagination across Papers, Projects, Conferences and Teaching.
- Closed rc.3 with critical Next.js security updates, a narrower anonymous function surface, and a stricter static check for the public API boundary.

### Code changes

`Public milestone and planning API`

- Added read-only `list_public_paper_milestones()` and `list_public_planning_allocations()` RPCs for milestone dates, status, committed capacity and stored half-month planning allocations.
- Extended the milestone RPC with FlowSavvy/Calendar state and timestamp, milestone title, and full associated Paper title (including private Papers); private Paper identifiers, slugs and notes remain withheld, and direct anonymous table reads remain denied.
- Reconciled the manually applied October migration in Supabase's history, brought the 14-operation Public API manifest and generated reference client into line with the live RPCs, and added strict response and privacy regression checks.
- Added a Milestones notice in Paper workspaces stating which milestone and Paper details the Academic API publishes, including for private Papers.

`dashboard and Catholic Calendar`

- Added the exact `@bgonzalezbustamante/catholic-calendar@0.1.0-beta.1` package and use its deterministic `getCatholicCalendarState()` and `getCalendarDisplaySummary()` APIs rather than duplicating calendar rules in Research Dashboard.
- Added the package's fixed two-item composed display above the four Home KPI cards, resolved for the current civil date in Europe/Amsterdam.
- Refined the Home Calendar card to mirror the standalone Catholic Calendar display at a smaller scale, including its coral left rule, subtle Oxford-blue gradient, serif display typography, muted icons, and natural wrapping; the decorative quotation marks were omitted for a cleaner Dashboard treatment.
- Added a direct link from the Home card to the Catholic Calendar application.
- Added the curated Christicons required by the package's display metadata under `public/catholic-calendar/` and documented their third-party licensing in `NOTICE`.
- Added two low-emphasis Owner controls in the Calendar card header: **Academic Website · On/Off** and **Stress test · On/Off**. Both default to inactive and neither hides the signed-in Dashboard Calendar display.
- Added a dedicated **Catholic calendar** section heading, changed the card date to the full weekday format (for example, Monday, 5 October 2026), and moved the standalone Calendar link below the composed display.
- Removed the four redundant Home mini-cards for Active papers, Net this week, Net this month, and Current plan; their substantive information remains available in the richer Dashboard sections below.
- Restyled the Teaching season activation control as the same compact **Teaching season · On/Off** pill used by the Calendar controls.
- Revised the **Activity over time** heatmap bands to 0h, <4h, 4–8h, 8–10h, 10–12h, and 12h+, updating both the displayed legend and the underlying colour thresholds.
- Changed **Open · 0d** periods in the Planning Annual timeline from green to a light-grey treatment, including the matching legend swatch, while leaving the shared Period load presentation unchanged.

`Papers`

- Moved **Milestones** ahead of **Submission and revision history** in Paper workspaces and their navigation, keeping all editing permissions and records unchanged.
- Replaced the generic Papers KPI row with five pastel status cards in the order Published, Review/revision, Writing/reframing, VOR typesetting, and Standby.
- Made each status card a direct filter link, adding combined Review/revision and Writing/reframing filters while retaining the individual workflow-status filters.
- Paginated each citation source's Snapshot history at one snapshot per page while leaving the citation trajectory chart unchanged.
- Replaced the Papers Archive dropdown with publication-index filtering (including an explicit Not specified option); retained an Archived papers link and compatible archive URLs.
- Added sorting by latest Google Scholar citation count, placing Papers without a stored Google Scholar snapshot last.
- Added Dataset after Preprint in the publication-index constraint, Website editing form, Public Academic API vocabulary and reference-client metadata.

`Projects, conferences and Teaching`

- Added Projects search across short/full title, funder, role and status, while retaining active-first ordering.
- Added Conference search across event names, short names, presentation titles, locations and authors, plus filters for year, presentation type, personal attendance and trips.
- Added Guest lecture to the controlled Conference presentation types in Supabase, Dashboard forms and Public Academic API vocabulary.
- Coloured Conference short-name badges consistently using Oxford blue, coral and aqua styles.
- Added Teaching search by course and institution, with institution, role, academic level and current/historical filters.
- Standardised the four principal lists with page sizes of Papers 10, Projects 5, Conferences 10 and Teaching 5; pagination now appears above and below results, preserves active filters, and includes First, Previous, Next and Last links.

`Hours and label management`

- Added the standard 188px Penguin Timeline day-state artwork to the bottom-right of the **Selected day** card in Working Hours, resolved directly from Dashboard work/coffee data, conference/travel records, Winter/Summer holidays, sick periods, Teaching-season state, and the installed Catholic Calendar package rather than calling the Academic API.
- Added the Penguin Timeline WebP runtime artwork under `public/penguins/` so Working Hours serves the selected-day image locally, while retaining `timeline.bgonzalezbustamante.com` only as the coral attribution/navigation link.
- Added 20-item pagination to Activity labels and 10-item pagination to Location labels, with inactive merged labels kept at the end of each list.
- Reduced the footprint of the Major Activity control inside Activity-label cards.
- Added a read-only **Activity relationships** subpage under Hours, linked directly below Work sessions. The tree shows explicit Project → Activity label → Paper relationships, explicit Teaching → Activity label assignments, observed Activity-label usage for standalone Papers, and other active labels without those relationships.
- Added relationship diagnostics for Project-backed Papers: **Missing Project assignment** identifies observed labels that have no Project assignment, while the stronger **Potential mismatch** state is reserved for labels explicitly assigned to a different Project. Missing-assignment notices also show non-Paper usage of the same label when present, helping identify mixed-purpose labels without treating them as hard errors.
- Replaced the Hours analytics **By paper** card with **By major activity**, grouping net working time into Research, Teaching, Administration, Outreach, or Unclassified while excluding Break.
- Added a guarded rc.3 data correction for the mixed-purpose Time Use consultancy history: it creates a dedicated Project Activity label, preserves the source label's description and major-activity classification, and moves only the 30 Paper-linked sessions (96h) associated with the consultancy Paper. The migration aborts if the expected Project, Paper, label relationships, or session totals have changed.
- Added an Hours **Danger zone** for atomically consolidating two active custom Activity labels or two active Location labels into a new canonical label whose visible name may reuse either source name.
- Implemented soft consolidation with fresh canonical IDs, immutable inactive source labels, and compact provenance metadata showing the paired source, canonical target, and merge date.
- Activity-label consolidation reassigns historical work sessions and compatible Project/Teaching label links in one database transaction; conflicting Project links, conflicting Teaching links, incompatible major-activity classifications, System labels, and Break labels block the operation.
- Location-label consolidation now mirrors Activity-label consolidation: matching historical work-session locations move to the new canonical location, while both source labels remain immutable provenance records; if either source was the default location, the new canonical location becomes the default.
- Added an rc.3 repair migration for location consolidations completed under the earlier behaviour, with an ambiguity guard so historical place text is never rewritten when one source name could map to multiple canonical locations.
- Replaced global per-owner label-name uniqueness with active/canonical-only uniqueness so a new canonical label can legitimately reuse the visible name of a merged historical source.
- Added database guards preventing merged Activity or Location labels from being edited, reactivated, or deleted through normal Dashboard operations.

`security and validation`

- Updated patched transitive dependencies after the rc.3 production audit surfaced `sharp@0.35.4` and `source-map-js@1.2.1`; the lockfile now resolves `sharp@0.35.5`, the matching Sharp/libvips platform packages, and `source-map-js@1.2.2` without changing direct application dependencies.
- Confirmed `npm audit --omit=dev` reports zero production vulnerabilities. The previously documented development-only `braces` advisory in the Next.js ESLint dependency chain remains intentionally unresolved because npm's forced fix would introduce a breaking downgrade.
- Re-ran lint, static Academic API contract validation, reference-client validation, live anonymous Public RPC validation, backup integration tests, production build, production dependency audit, and full-history Gitleaks checks successfully before merging this batch.
- Left the `unrs-resolver` postinstall script unapproved because the current lint/build toolchain does not require an additional install-script allow-list change.
- Upgraded `next` from 16.3.6 to 16.4.4 and `eslint-config-next` from 16.3.2 to 16.4.4 after the rc.3 close-out audit reported ten Next.js advisories affecting 16.3.6, including two critical unauthenticated remote code execution issues (Image Optimization with SVG files, and `use cache` functions returning typed arrays) and a high-severity Server Actions denial of service. `npm audit --omit=dev` again reports zero production vulnerabilities.
- Closed a Coauthor write gap: the Coauthor paper-field guard now also blocks direct changes to `papers.language`, which had been added after the guard was written.
- Made anonymous EXECUTE revocation explicit in migrations for 14 authenticated-only RPCs (invitations, managed accounts, paper create/update, Coauthor collaboration, default location) whose migrations revoked access only from `PUBLIC`. Live anonymous probes confirmed that production already denies these calls (`42501`); the explicit revokes keep the repository's migration history authoritative instead of relying on project-level default privileges.
- Reconciled Supabase's production migration history with the repository: 18 September–October migrations recorded under SQL-editor timestamps were re-recorded under their repository versions, and five applied but unrecorded migrations (Paper language, Google Scholar snapshot exposure, Project role, controlled Project/Teaching roles, daily coffee counts) were marked applied after confirming their objects in production. Only history rows changed; no schema SQL was re-run. Production migrations now go through `supabase db push`, so repository filenames remain the history versions.
- Hardened `npm run check:public-api`: it now replays function DDL and EXECUTE grants across all migrations and fails unless the anon-executable function set equals the manifest's RPCs, and it fails on any table privilege granted to anon. The live check also confirms that RLS-only tables return no anonymous rows and that an authenticated-only RPC rejects anonymous calls.

`Academic API and settings`

- Added the RLS-protected `calendar_settings` table with owner-level `catholic_calendar_active` and `stress_test_active` booleans.
- Added `get_public_calendar_settings()` as a new anonymous-safe Public RPC v1 operation returning only those two flags. The first controls whether the Academic Website enables its Catholic Calendar integration; the second lets the Website substitute a deliberately long composed display for layout testing. The underlying settings row, owner ID, and timestamps remain private.
- Kept `get_public_teaching_settings()` unchanged so existing strict Teaching-season consumers remain compatible.
- Added Calendar settings to the Academic Website consumer contract and extended the reference client, generated metadata, strict runtime validation, regression tests, live privacy checks, and API documentation for the new RPC.

---

## v1.0.0-rc.2 "Rustic Peak"

Released 5 Oct 2026.

### Summary

- Expanded source-backed Planning so conferences, trips, Teaching schedules, and dated blocked events contribute consistently to research-capacity planning.
- Extended Public RPC v1 with richer work analytics, public-safe availability, Teaching-season state, and Software Ecosystem data, backed by a portable reference client and stricter validation.
- Added the Software Ecosystem registry and protected backup operations for Research Dashboard, Supervision Portal, and Household Finances.
- Refined annual Planning navigation, overdue-milestone visibility, list pagination, security checks, and licensing documentation.

### Code changes

`source-backed planning and dashboard`

- Replaced new manual blocked-time authoring with source-backed commitments while retaining historical manual allocations as Legacy records.
- Added Personal attendance and Involves trip controls to Conference records. Personally attended conferences use exact inclusive dates; trips add one travel day before and after.
- Grouped repeated presentation records for the same conference into one attendance/trip commitment, while keeping genuinely different dated overlaps additive and visibly flagged.
- Added recurring Teaching planning months and 0/1/2 committed days per week, converted to 0/2/4 committed days in each active half-month across the covered years.
- Added exact dated Winter holiday, Summer holiday, Administrative, and Sick events as Planning sources.
- Added per-source/per-period FlowSavvy/Calendar state for Conference, Teaching, and dated blocked events; source scheduling changes reset that state.
- Updated the main Dashboard to use the same source-backed Planning derivation and strengthened the overdue-milestones warning with linked affected papers.
- Replaced the redundant Monthly overview with a clickable 12-month Annual timeline, including previous/next-year navigation, persistent fortnight selection, and shared load bands.
- Fixed Teaching Portfolio saves after the Planning expansion and corrected persistence/presentation of Conference attendance and trip settings.

`academic API and public data`

- Extended `get_public_work_analytics(year)` so each daily record exposes both `net_minutes` and `coffee_count`, while keeping raw logs and work sessions private.
- Added `list_public_availability(year)` for conference trips, Winter/Summer holidays, and generic unavailable periods. Duplicate public ranges are rejected and repeated conference presentations collapse to one trip range.
- Extended public Conference data with `personal_attendance` and `involves_trip`, with trip status requiring personal attendance.
- Added `get_public_teaching_settings()` to expose only the owner-level `teaching_season_active` flag.
- Added `list_public_software()` and `get_public_software(slug)`, including controlled software vocabularies and suppression of private repository URLs.
- Added `packages/academic-api-client/`: a transport-agnostic TypeScript reference client, generated contract metadata, canonical types, and strict runtime validators.
- Added `npm run check:academic-api-client` and extended `npm run check:public-api:live` so live RPC responses use the same validators while direct anonymous table access is checked separately.
- Updated the Academic API manifest, documentation, architecture notes, migration definitions, validator tests, and consumer mappings to match the expanded Public RPC v1 contract.
- Aligned the conference-grouping migration filename with the production Supabase migration version recorded during rc.2 closeout.

`software ecosystem`

- Added an Owner-only Software Ecosystem module as the canonical registry for Applications, Websites, Utilities, Reusable components, Packages/libraries, APIs/services, Data products, Templates, and Other items.
- Added name/slug/description, current version, controlled development stage and status, repository visibility and URL, production/demo and documentation URLs, start/end year, Featured state, and independent public exposure.
- Kept repository visibility separate from public profile exposure so private repositories can have public software profiles without exposing their repository URLs.
- Added RLS-protected `software_items` and `software_public_metadata` storage, Owner CRUD workflows, and 10-item pagination.

`backup operations`

- Added an Owner-only Backups page using private GitHub Releases and Actions metadata from `bgonzalezbustamante/apps-backups`.
- Added Healthy, Running, Attention, and Stale states, with successful backups considered stale after eight days and newer failed/cancelled attempts taking precedence as Attention.
- Added a typed server-side allow-list for the three backup workflows, tag prefixes, display labels, and Sunday UTC schedules.
- Added encrypted archive size, latest workflow attempt, retention information, private release/run links, and manual workflow dispatch with duplicate-run protection and post-dispatch polling.
- Kept the GitHub token, source Supabase credentials, age private key, archive bytes, restore operations, and retention/pruning outside browser code; recovery remains owned by `apps-backups`.
- Uses standard Bearer authentication with an explicit GitHub REST User-Agent and safe status diagnostics; backup-health regression tests are part of the permanent Verify workflow.

`navigation and list views`

- Renamed the compact utility-navigation item to **Software** and added **Backup**, while retaining **Software Ecosystem** as the page title.
- Standardised Papers, Projects, Conferences, and Teaching on 10-item pagination with First, Previous, Next, and Last controls and valid-page clamping.

`security, licensing, and release validation`

- Added `NOTICE` to clarify that third-party logos, trademarks, crests, and institutional branding are outside the repository MIT licence.
- Recorded GHSA-vfj7-8cjw-p6xm / CVE-2026-93687 in the development-only ESLint/Next.js dependency chain. Full `npm audit` reports five high-severity findings through `braces@3.0.3`, while `npm audit --omit=dev` reports zero production vulnerabilities; the unsafe forced downgrade is intentionally avoided and follow-up remains tracked in issue #36.
- Final rc.2 validation passed lint, static Academic API checks, reference-client tests, backup-integration tests, production build, live anonymous API validation, Netlify deployment checks, and production Supabase availability verification.
- The final full-history Gitleaks scan covered 655 commits and approximately 2.64 MB with no leaks found.
- Supabase leaked-password protection remains deferred to a future hardening batch.

---

## v1.0.0-rc.1 "Distant Forge"

### Summary

- Started `v1.0.0-rc.1 "Distant Forge"` as the public-website administration phase for Research Dashboard.
- Added a separate public presentation layer for papers while keeping internal research workflow and collaboration data private.
- Integrated paper-specific public website settings directly into each Paper workspace rather than maintaining a separate Website editing module.
- Added narrowly scoped anonymous Supabase RPC contracts for curated publications and aggregate work analytics.
- Added a public Academic API documentation surface at `/api`, establishing the existing curated Supabase interface as `Public RPC v1` without introducing a parallel REST API.

### Code changes

`website administration`

- Consolidated the bottom utility navigation into one compact row: Authors, Access, Account, and Sign out.
- Added Teaching after Conferences in the main authenticated navigation.
- Styled Authors, Access, and Account as matching compact Oxford-blue outline controls; Sign out uses the same compact dimensions with its filled Oxford-blue treatment.
- Removed Website from the bottom utility navigation and retired the standalone Website page as an editing surface; /website now redirects to Papers.
- Simplified publication visibility to Private or Public; Private records are unavailable anonymously, while Public records appear in the public listing and support stable slug lookup.
- Moved website-specific paper controls into each Paper workspace: visibility, stable public slug, Featured state, Publication index, preferred Citation, and Key highlight presentation fields.
- Reorganised each Paper workspace as Overview → Submission and revision history → Milestones → Citations → Associated projects → Conference presentations → Website, keeping Website at the bottom.
- Restored Milestones to the active Paper workspace in the position previously occupied by standalone Notes, with planned/completed/cancelled statuses, target/completion dates, and milestone-specific notes; standalone Paper Notes are now deprecated from the active UI while their underlying data structures remain intact.
- Kept Milestones out of Papers list sorting and table columns; the top Paper summary now reports total milestones and the number still planned.
- Replaced the top Next milestone summary card with the number of associated conference presentations.
- Added a read-only Associated projects section above Conference presentations in each Paper workspace.
- Deprecated Target journal or venue from the active Paper UI; Current journal or venue remains the canonical venue and continues to feed the public publication contract.
- Made Started an automatic derived date based on the earliest Activity-labelled work session linked to the paper; papers without a labelled work session display no start date.
- Changed the Papers list default ordering to Started most recently, using the same derived start date, and replaced the Next milestone table column with Started.
- Refined Papers sorting to three options only: Published most recently, Started most recently, and Recently updated. Published most recently is now the default; undated publications follow dated publications and are ordered by derived Started date.
- Removed manual display ordering and ordered the public publication contract by publication date, newest first, with undated papers following dated publications.
- Replaced free-text Publication index with a controlled optional category: WoS-SSCI, Scopus, WoS-ESCI, Book chapter, SciELO/Latindex, Working paper, or Preprint.
- Expanded the Paper workflow status vocabulary to Writing, Under review, Revise round, Published, Reframing, VOR typesetting, Standby, and Deprecated; the two new statuses are supported consistently by forms, filters, badges, Dashboard rendering, RPC validation, and the database constraint.
- Added Project and SI File to Paper Research links for owners and coauthors. Both are exposed as nullable `project_url` and `si_file_url` fields in the public paper list/detail RPCs, while Overleaf remains private and absent from all anonymous publication contracts.
- Reused canonical Paper workspace metadata for title, authors, abstract, current venue, publication date, language, and approved research links instead of maintaining duplicate public summary or venue fields.
- Added an optional constrained Paper language field with English, Spanish, Portuguese, Dutch, German, French, and Italian; existing papers remain unspecified until populated.
- Kept a simple public-contract preview and a direct link back to each normal paper workspace.
- Added Website pagination with 10 papers per page while preserving the current page after saving public settings.
- Added an optional Key highlight editor for publication detail pages with short highlight text, a static image filename, required accessible alt text when an image is configured, and an optional caption/source line; corrected the filename input so local asset names such as `diff_lm_retweets.png` are accepted without browser URL validation.
- Standardised publication highlight assets under `academic-website/public/publication-highlights/<paper-slug>/<filename>` and accepted PNG, WebP, JPG, and JPEG filenames.

`public publication boundary`

- Retained `paper_public_metadata` as a one-to-one presentation table keyed to `papers`, with all papers Private by default.
- Simplified visibility from Private/Public/Unlisted to Private/Public.
- Renamed the optional public category field to Publication index.
- Removed public summary, public venue, and display-order fields from the presentation table.
- Updated `list_public_papers()` and `get_public_paper(slug)` to expose canonical abstract, current venue, and language and to return only explicitly Public papers.
- Extended both Public paper RPCs with nullable `google_scholar_citations` and `google_scholar_citations_captured_on`, derived only from the latest stored snapshot whose source normalises to Google Scholar.
- Kept citation history private: the anonymous contract exposes no citation snapshot IDs, source field, historical snapshots, internal paper IDs, or non-Google-Scholar citation data, and `citation_snapshots` remains unavailable to `anon` directly.
- Continued to expose only ordered author names and whitelisted DOI/publication, preprint, GitHub, and Dataverse links.
- Extended `get_public_paper(slug)` with nullable preferred Citation and Key highlight detail fields while leaving `list_public_papers()` unchanged.
- Returned only the Key highlight filename rather than a deployment-specific URL so the academic website can resolve the asset from its own `public` directory.
- Continued to exclude working-session detail, planning, milestones, notes, submission/revision history, internal workflow status, permissions, invitations, audit records, profiles, author emails/affiliations/ORCIDs, Overleaf links, and arbitrary links.


`projects`

- Added a new Dashboard Projects module with short title, long title, abstract, optional project Role, funder, optional public funder note, optional canonical project URL, optional start/end years, and Active/Completed status.
- Constrained Project Role to Principal Investigator, Research Associate, Consultancy Chief, or Consultant in both the Dashboard UI and database, while leaving existing unpopulated roles as Not specified.
- Added Private/Public project visibility with a stable public slug and Featured state; projects remain Private by default.
- Added optional project and funder image filenames resolved by the academic website from `/projects/<slug>/<filename>` and `/funders/<filename>`.
- Added many-to-many project-paper associations without changing canonical paper metadata.
- Added many-to-many project-conference-presentation associations using the existing conference records rather than duplicating presentation metadata; public project presentation objects now also carry conference start/end dates.
- Added project-to-activity-label assignments for Dashboard-only hour tracking, with each activity label restricted to one project to prevent double-counting.
- Added tracked project hours derived from assigned activity labels without exposing the label assignments or work-session detail publicly.
- Added `list_public_projects()` and `get_public_project(slug)` as explicit anonymous-safe project contracts, including the optional project Role, funder note, canonical project URL, start/end years, Featured state, Public paper slugs, and public-safe associated conference-presentation metadata.
- Limited public project publication associations to slugs of papers that are themselves explicitly Public; Private papers never appear in the public project contract.



`teaching portfolio`

- Added a Dashboard Teaching module for maintaining courses and teaching activities as a structured Teaching Portfolio.
- Added canonical course/activity fields for name, university/institution, summary, start year, optional end year or Still teaching state, one or more levels (Undergraduate/Master/PhD), cumulative times taught, and cumulative students across cohorts.
- Added an optional controlled Teaching Role with Course Convenor, Lecturer, Tutor, Thesis Supervisor, and Examiner; existing Teaching items remain Not specified until populated.
- Added Private/Public Website visibility, an optional stable public slug, and an optional validated course image filename.
- Standardised Teaching Portfolio static assets under `academic-website/public/teaching/<filename>`, avoiding a slug dependency because teaching cards do not require detail pages.
- Added many-to-many-style Teaching Portfolio activity assignments with each Teaching-classified activity label restricted to one portfolio item to prevent double-counting within teaching analytics.
- Restricted Teaching Portfolio assignments to non-Break activity labels whose major activity is explicitly Teaching, and prevented linked labels from being reclassified until unlinked.
- Added private Dashboard aggregates for tracked teaching hours and session counts derived from linked activity labels.
- Added `list_public_teaching()` as an anonymous-safe academic-website card contract exposing only optional slug, name, institution, summary, optional controlled role, period/current state, levels, times taught, cumulative students, and course image filename.
- Kept Teaching activity-label relationships, tracked hours/session counts, owner metadata, and internal IDs out of the public contract.
- Expanded Teaching Portfolio level from a single value to a multi-select array so a course can be classified across combinations such as Master and PhD while preserving existing records.

`conferences`

- Moved conference presentations out of individual Paper workspaces into a dedicated Dashboard Conferences module.
- Preserved the existing conference fields and added a required short event name alongside the full conference/event name; both names are public, while ordered presentation-specific authors can differ from the linked paper.
- Replaced the single conference date in the Dashboard with required start/end dates, backfilling existing records as same-day ranges and preserving `presentation_date` temporarily as a deprecated public alias for `start_date`.
- Restricted Presentation type to exactly `Conference paper`, `Keynote`, or `Workshop` in both the UI and database.
- Made the paper association optional and Dashboard-only; conference records can exist without a linked paper.
- Migrated the existing conference presentation in place and changed paper deletion behaviour to clear the optional link rather than delete the conference record.
- Added Owner editing and Viewer read-only access; paper-scoped Coauthors no longer edit conference records through Paper workspaces.
- Added a read-only linked-presentations section to each Paper workspace and an authenticated `list_paper_conference_presentations(paper_id)` contract so anyone who can view that paper can see its linked presentation metadata without receiving conference edit rights or access to private conference notes.
- Added `list_public_conference_presentations()` as an anonymous-safe academic-website contract exposing full and short event names, start/end dates, constrained presentation type, event metadata, and ordered presentation authors while keeping notes, owner, and linked-paper identifiers private.
- Added Conferences pagination with 10 presentations per page while retaining full-dataset KPI counts and the existing upcoming-first ordering.

`milestone-backed planning`

- Made capacity-bearing Paper Milestones the canonical source for new research planning commitments.
- Added optional 5-, 10-, or 15-day committed capacity to milestones; capacity-bearing milestones require a target date and map automatically to the half-month containing that date.
- Added milestone-level FlowSavvy/Calendar state and timestamp tracking, editable from Papers and surfaced directly in Planning.
- Reset a milestone's FlowSavvy/Calendar state automatically when its target date or committed days change, requiring the revised commitment to be reconfirmed in the calendar.
- Aggregated multiple capacity-bearing milestones for the same paper and half-month into one Planning paper card while retaining the individual milestones and their FlowSavvy states underneath.
- Changed Planning so new manual allocations can be created only for Blocked Time (Teaching, Conference, Holiday, or Administrative); new manual paper allocations are also rejected at the database layer.
- Preserved existing manual paper allocations as Legacy manual records for continuity; when a paper has milestone-backed capacity in the same half-month, the milestone-derived commitment takes precedence for capacity and analytics to prevent double-counting.
- Extended selected-period, monthly, annual, planned-versus-actual, and main Dashboard planning calculations to use milestone-backed research capacity consistently.
- Kept manual Blocked Time independent of Paper Milestones and unchanged as a Planning input.
- Updated Standby-paper guidance so returning a paper to active planning is done by creating or revising a capacity-bearing milestone.
- Restored the compact FlowSavvy/Calendar task indicators used by the earlier Planning UI: ☑ Added, ☐ Not added, and a partial state for aggregated milestone-backed paper commitments.
- Standardised FlowSavvy/Calendar actions across milestone-backed research and manual Blocked Time so both can be marked added or not added directly from their Planning cards.
- Compacted those FlowSavvy actions and differentiated them visually: green for Mark added and amber for Mark not added.
- Removed the repeated per-milestone Added/Not added FlowSavvy status line inside milestone-backed cards; the card-level aggregate status remains, while each milestone keeps its individual Mark added / Mark not added action.

`dashboard priorities and weekly signals`

- Kept the earliest dated planned milestone as the strongest criterion for Papers requiring attention.
- Refined the status tie-breaker to Revise round → Reframing → Writing → VOR typesetting → Under review → all remaining statuses, with Recently updated used after equal priority.
- Applied the status tie-breaker when two papers share the same planned milestone date rather than relying implicitly on the source query order.
- Expanded Papers requiring attention from five to ten papers, displayed as an explicitly numbered 1–10 priority list in two columns of five across the full Dashboard width.
- Removed the redundant Working Hours card from the upper Dashboard because Weekly signals already summarises weekly workload.
- Added compact net weekly workload beside the Gross workload total in Weekly signals while retaining the gross-workload range indicator.
- Replaced the separate Current research allocation card with an Overdue milestones card that counts planned milestones whose target dates are before today and identifies the oldest overdue commitment; the Current planning period card remains unchanged.
- Made the Overdue milestones action contextual by linking directly to the paper containing the oldest overdue milestone and hiding the action when there are no overdue milestones.

`release notes`

- Added pagination to the public Release Notes page with 3 releases per page.
- Condensed Distant Forge release notes into an easy-to-read capability summary while retaining implementation detail in this CHANGELOG.

`public work analytics`

- Added `get_public_work_analytics(year)` for the future public website.
- Exposed only daily net working minutes for reproducing Activity over time, yearly average net working minutes per working day, and yearly average coffees per working day.
- Kept raw session start/end times, activity labels, locations, linked papers, break records, and daily coffee counts private.
- Reused the Dashboard definition of a working day: a daily log with at least one work session.

`academic API`

- Added the public `/api` documentation page and established the current anonymous-safe Supabase interface as **Academic API (Public RPC v1)**.
- Added `lib/academic-api-contract.json` as the canonical repository manifest for public fields, controlled vocabularies, privacy exclusions, and downstream consumers; the page renders from this manifest rather than duplicating contract data in UI code.
- Documented and validated the current publication, project, conference, teaching, and work-analytics RPC surface while preserving the existing architecture: Supabase Data API/RPC with a publishable key, no direct anonymous table access, and no parallel `/api/v1/*` REST façade.
- Added `npm run check:public-api` for migration/contract comparison and optional live boundary validation; added the Node 24 verification workflow for pull requests and `main` covering install, lint, API-contract validation, and production build.
- Added `npm run check:public-api:live` as a local release/maintenance shortcut that reads the public Supabase configuration from `.env.local` before running the live anonymous-boundary validation.
- Added `ARCHITECTURE.md` for the system-of-record, privacy, and versioning model; integrated Academic API with Release notes and the public footer, documented Academic Website and Academic CV Studio as consumers, and added contact guidance for prospective consumers.

`author directory`

- Fixed Dashboard-account linking for bibliographic authors by matching an active Owner/Coauthor account to exactly one author record on a shared paper using an exact canonical-name or email match.
- Backfilled existing unambiguous author/account links and added private triggers so future paper membership and authorship changes keep the Author directory linkage in sync automatically.

`database and security`

- Kept RLS on `paper_public_metadata` and limited direct table access to authenticated Owner reads/updates through existing ownership helpers.
- Kept anonymous access behind explicit RPC `EXECUTE` grants rather than anonymous table access, consistent with the October 30 Supabase Data API behaviour.
- Preserved unique lowercase public slugs and automatic Private metadata creation for newly created papers.
- Kept publication/project/teaching images as static assets owned by the separate academic website repository rather than introducing Supabase Storage; the Dashboard stores only validated filenames and never stores deployment-specific asset URLs.
- Restricted the anonymous application function surface to deliberate public publication, project, conference, teaching, and aggregate analytics RPCs.
- Updated transitive development dependency `brace-expansion` from 1.1.18 to 1.1.21 and from 5.0.9 to 5.0.12 via `npm audit fix` to resolve the newly reported denial-of-service advisories; `npm audit`, lint, and the production build all pass.

### Release status

- Released `v1.0.0-rc.1 "Distant Forge"` on 1 Oct 2026.
- Red Raven remains the preceding beta release.

---

## v0.1.0-beta.5 "Red Raven"

### Summary

- Released `v0.1.0-beta.5 "Red Raven"` on 24 Sep 2026.
- Added five compact yearly top-activity cards beneath Major activity distribution, showing the most-used non-Break Hours activity labels and their recorded time.
- Added FTE-equivalent estimates to the yearly top-activity cards using a 40-hour week, prorating the current-year reference through the current day.
- Hardened Hours and Dashboard yearly work-session reads so datasets above Supabase’s 1,000-row response limit remain complete.
- Updated Next.js from 16.3.2 to the patched 16.3.6 release for GHSA-vcvr-r3jv-pc5j / CVE-2026-94545.
- Patched the transitive development dependency `js-yaml` from 4.3.1 to 4.3.2 to resolve GHSA-2883-xcg3-v3hh reported by `npm audit`.

### Code changes

`dashboard analytics`

- Aggregated non-Break work-session durations by Hours activity label within the selected Dashboard year.
- Ranked activity labels by total recorded duration, using alphabetical order only as a tie-breaker, and displayed the top five beneath the major-activity plot and coffee indicator.
- Kept activity-label ranking independent of major-activity classification, so unclassified labels can still appear when they are among the five most-used activities.
- Added an FTE-equivalent line beneath each top activity, using 1.0 FTE = 40 hours/week × 52 weeks = 2,080 hours for completed years.
- Prorated the 2,080-hour reference by the fraction of the calendar year elapsed for the current year so in-progress FTE estimates are not understated.

`reliability`

- Paginated yearly work-session reads in Hours and Dashboard analytics in deterministic 1,000-row batches.
- Ordered pagination by daily log, start time, and session ID so late-day sessions remain visible as the dataset grows.

`security and maintenance`

- Upgraded the production Next.js runtime from exactly pinned 16.3.2 to exactly pinned 16.3.6, which contains the fix for GHSA-vcvr-r3jv-pc5j / CVE-2026-94545.
- Audited the application for the affected Node.js `next/og` / `ImageResponse` path and found no use of dynamic Open Graph image generation or request-controlled SVG content in that path.
- Kept `eslint-config-next` at 16.3.2 because the advisory affects the Next.js runtime and verification found no compatibility requirement to broaden the patch.
- Updated the transitive ESLint development dependency `js-yaml` from 4.3.1 to 4.3.2 to resolve GHSA-2883-xcg3-v3hh and clear the remaining `npm audit` finding.

### Release status

- Red Raven is the current beta release.
- Released: 24 Sep 2026.

---

## v0.1.0-beta.4 "Golden Vale"

### Summary

- Released `v0.1.0-beta.4 "Golden Vale"` on 27 Aug 2026.
- Corrected local Supabase Auth redirect configuration for HTTP localhost and 127.0.0.1 development URLs.
- Added release-date tags to the in-app Release Notes.
- Added pagination to the Papers module with 10 papers per page while preserving search, status, archive, and sort selections.
- Simplified authenticated navigation by showing the signed-in profile name directly on the Account button instead of as a separate navbar label.
- Added pagination and configurable ordering to the Author Directory.
- Added major-activity classification for Hours labels and a yearly Dashboard activity-distribution pie chart.
- Added yearly coffee totals and average coffees per working day to the major-activity analytics.
- Moved the yearly Activity over time heatmap from Hours to Dashboard Cross-module analytics.

### Code changes

`development and configuration`

- Updated `supabase/config.toml` so local Auth redirect URLs use HTTP consistently for both `localhost` and `127.0.0.1`.
- Updated the package and application release identity to `v0.1.0-beta.4 "Golden Vale"`.

`release notes`

- Added release-date metadata to each release entry and displayed it as a compact tag alongside release status.
- Finalised the beta.4 release entry as `Golden Vale` with a 27 Aug 2026 release date.

`papers and authors`

- Added pagination to the Papers list with 10 papers per page.
- Preserved existing search, status, archive, and sort parameters when navigating between paper pages.
- Reset Papers pagination naturally to page 1 when filters are reapplied.
- Added pagination to the Author Directory with 10 authors per page.
- Added Author Directory ordering by alphabetical name or descending number of associated papers.
- Refined Dashboard research-pipeline ranking after dated milestones to prioritise Revise round, Writing, Under review, then all other statuses.

`navigation`

- Removed the separate signed-in profile-name label from the authenticated navbar.
- Reused the existing profile name as the `/account` button label, with `Account` retained as a fallback when no profile name is available.

`hours and dashboard analytics`

- Added a `major_activity` classification to activity labels for Research, Teaching, Administration, and Outreach.
- Treated the protected system Break label as Breaks automatically without weakening existing system-label protections.
- Added owner controls in Hours for classifying custom activity labels, including an explicit unclassified state for historical labels not yet assigned.
- Added a yearly major-activity pie chart to Dashboard Cross-module analytics.
- Reported unclassified historical time separately rather than forcing it into a major activity or silently including it in the pie denominator.
- Compacted the major-activity classification control and added a small confirmation notice after a classification is saved.
- Refined the major-activity chart palette with pastel tones for Research, Teaching, Administration, Outreach, and Breaks.
- Added the total number of recorded coffees in the selected year and the average number of coffees per working day below the major-activity distribution.
- Moved the yearly Activity over time heatmap from Hours into Dashboard Cross-module analytics, between Monthly workload and Major activity distribution.
- Kept the heatmap based on daily net working time and connected it to the same selected-year navigation as the surrounding Dashboard analytics.

### Release status

- Golden Vale is the current beta release.
- Released: 27 Aug 2026.

---

## v0.1.0-beta.3 "Misty Delta"

### Summary

- Added Phase F multi-user access with additive **Viewer** and paper-scoped **Coauthor** capabilities.
- Added dashboard-wide read-only Viewer access for administrative/support users, enforced through both UI controls and Supabase RLS.
- Added paper-scoped coauthor access, including collaborative editing of full title, authors, abstract, target/current venue, research links, milestones, presentations, and attributed notes.
- Added Owner-side access management with invitations, onboarding, Viewer permissions, Coauthor assignments, and managed-account lifecycle controls.
- Added personal account management with display-name, email, and password changes, together with password recovery.
- Added an Author Directory for maintaining canonical bibliographic author names across papers.
- Kept short title, workflow status, revision round, dates, submission/publication history, citations, archive state, Hours, and Planning owner-only.
- Added note attribution rules so coauthors can edit/delete only their own notes while the Owner can edit/delete any note without changing its creator.
- Added safe Markdown and LaTeX-style research-text rendering for abstracts, milestone notes, presentation notes, and paper notes.
- Added managed location labels in Hours, including one selectable default location for new work sessions.
- Refined Planning with FlowSavvy/Calendar wording, combined Selected period/Period load presentation, standby-paper shortcuts, and editable allocation periods.
- Added default author prefill for new papers.
- Refined Viewer warnings and read-only controls so mutation controls are hidden immediately while GET navigation/filter forms remain available.
- Restored read-only coffee visibility in Daily context for Viewer accounts.
- Updated release identity and footer for `v0.1.0-beta.3 "Misty Delta"`.
- Completed the Phase F.6 permission audit and hardening checkpoint.
- Added an append-only, Owner-visible access history for invitations, Viewer permissions, Coauthor assignments, and managed-account changes.
- Made archived papers read-only for assigned Coauthors while preserving reference access and Owner restoration.
- Added automatic cleanup of unused onboarding accounts when invitations are cancelled.
- Removed unnecessary `TRUNCATE`, `TRIGGER`, and `REFERENCES` privileges from Data API roles.

### Code changes

`permissions and collaboration`

- Added `dashboard_members` support for Owner and Viewer dashboard roles.
- Reused `paper_members` for paper-scoped Coauthor memberships.
- Added combined Viewer + Coauthor behaviour so dashboard-wide access can remain read-only while assigned papers expose collaborative controls.
- Added an Owner-only Access area for invitations, Viewer permissions, Coauthor assignments, and managed-account administration.
- Added invitation and onboarding workflows for new collaborators, including cancellation and unused-account cleanup.
- Added paper-specific RLS helpers and policies for collaborative author, link, milestone, presentation, and note operations.
- Added trigger-level protection so coauthors cannot alter short title or owner-controlled workflow fields even through direct API requests.
- Added an atomic coauthor metadata update path for title, abstract, venues, authors, and research links.
- Added route restrictions so coauthor-only accounts can access only assigned papers rather than Dashboard, Hours, or Planning.
- Hid owner-only paper hours from coauthor-only accounts instead of displaying misleading zero values.

`paper notes and research text`

- Preserved immutable note creator attribution.
- Allowed the Owner to edit or delete collaborator notes while keeping the original creator.
- Limited coauthor note editing/deletion to notes created by the same account.
- Added safe Markdown rendering for headings, emphasis, lists, links, code, blockquotes, and fenced code blocks.
- Added LaTeX-style notation support for `$...$`, `$$...$$`, `\(...\)`, `\[...\]`, common mathematical commands, and selected text-formatting commands.
- Added formatting hints to abstract and research-note textareas.

`working hours`

- Added managed location labels alongside activity labels.
- Backfilled distinct historical session-place values into location labels while retaining `work_sessions.place` as the historical snapshot.
- Added active/inactive location labels and protected deletion when historical sessions use a label.
- Added one default location per owner and preselected it for new work sessions while retaining the complete location dropdown.
- Moved Location labels to the bottom of the Hours module after Activity labels.
- Refined location-label validation messages so errors appear within the Location labels section.
- Restored read-only display of recorded coffee counts for Viewer accounts.

`planning`

- Renamed FlowSavvy references to **FlowSavvy/Calendar**.
- Placed Selected period and Period load in one responsive row.
- Added a standby-paper card with direct links to paper workspaces.
- Added period reassignment to existing planning-allocation edit controls.
- Added duplicate-allocation protection when moving an allocation between periods.

`papers`

- Added `Bastián González-Bustamante` as the default author prefill on the new-paper form.
- Added an Author Directory for maintaining canonical author names and reusing them across paper records.
- Added collaborative paper-detail editing without exposing the short title to coauthors.
- Kept archive/restore and the full owner edit route owner-only.

`viewer experience`

- Added a visible Viewer badge and read-only access notice.
- Hid mutation controls before hydration to avoid transient clickable edit controls.
- Kept GET forms such as date navigation, search, sorting, and filters available.
- Improved blocked-mutation fallbacks so they return accurate section-specific messages rather than generic page-load errors.

`release and development`

- Updated the application version to `0.1.0-beta.3` and codename to `Misty Delta`.
- Updated README release identity and collaboration features.
- Updated the site footer to show the release version/codename and author/developer links.
- Extended reproducible Supabase migrations through the Phase F Viewer/Coauthor permission model.
- Added the final Phase F.6 migration for access auditing, active-account enforcement, archived-paper collaboration rules, and direct-API privilege hardening.

### Notes

- Viewer and Coauthor capabilities are additive rather than mutually exclusive.
- A Viewer can read Dashboard, Hours, Planning, and all accessible Papers but cannot mutate dashboard data.
- A Coauthor-only account can access assigned papers and the permitted collaborative fields only.
- A Viewer + Coauthor can read the complete dashboard and edit only the permitted fields on assigned papers.
- Markdown/LaTeX support stores plain text; unsupported TeX commands remain visible rather than being executed as raw HTML.
- Application data remain stored in Supabase and are not committed to the repository.
- The web application remains authenticated even if the source-code repository is public.
- Institutional branding assets remain subject to their respective rights and are not covered by any repository licence.

### Release status

- Phase F is complete through F.6.
- Misty Delta is ready for final verification and release tagging.

---

## v0.1.0-beta.2 "Ember Orchard"

### Summary

- Unified working-time aggregation across the Hours module and Dashboard analytics.
- Added weekly workload and coffee signals to the Dashboard.
- Changed Dashboard planning indicators to display hours using 1 planned day = 8 hours.
- Added direct links from Planning allocations to their corresponding paper workspaces.
- Changed the authenticated navigation identity from email to the profile full name.
- Refined the Working Hours layout so Selected day and Daily log appear side by side above Work sessions.
- Added local Supabase CLI configuration through `supabase/config.toml`.

### Code changes

`working hours`

- Centralised day, week, month, and year aggregation logic in shared analytics utilities.
- Kept Gross, Break, Net, paper-linked, unassigned, coffee, and working-day definitions consistent across modules.
- Reorganised the top of the Hours page so Selected day and Daily log share one responsive row.
- Simplified the Daily log presentation by keeping daily-context information within its card.

`dashboard and analytics`

- Strengthened the Home overdue-milestones warning state and replaced the single oldest-paper action with linked short-title pills for every paper with an overdue planned milestone.

- Reused the shared Hours calculations for monthly workload and period summaries.
- Added Monday–Sunday gross-workload traffic-light indicators:
  - below 30 hours: orange
  - 30–39 hours: yellow
  - 40–59 hours: green
  - 60–89 hours: yellow
  - 90 hours or more: orange
- Added a weekly coffee signal based on the number of logged days exceeding six coffees:
  - zero to two days: green
  - three or more days: orange
- Changed current planning indicators from committed days to hours using an 8-hour planned working day.
- Retained monthly workload as net recorded working hours.

`planning`

- Added direct navigation from paper allocations to the associated paper workspace.
- Kept blocked-time allocations as non-linked planning entries.

`authentication and navigation`

- Changed the signed-in user identifier in the navigation from email address to `profiles.full_name`.

`development and database`

- Added `supabase/config.toml` for local Supabase CLI configuration.
- Kept secrets outside version control through environment-variable references.
- Retained reproducible schema migrations and full local-database reconstruction as future work.

### Notes

- This release remains a single-owner beta.
- Phase F collaboration, coauthor access, and paper-level permissions remain deferred.
- Application data remain stored in Supabase and are not committed to the repository.
- The web application remains authenticated even if the source-code repository is public.
- Institutional branding assets remain subject to their respective rights and are not covered by any repository licence.

### Roadmap

- Add reproducible Supabase schema migrations and local development workflow.
- Add Phase F collaboration, coauthor access, and paper-level permissions.

---

## v0.1.0-beta.1 "Ember Willow"

### Summary

- Added the first production-ready beta of the Research Dashboard.
- Added invitation-only authentication and protected application routes through Supabase Auth.
- Added paper management with statuses, milestones, revision/submission history, presentations, notes, links, citations, and archiving.
- Added manual working-hour logging with activities, breaks, locations, coffee counts, optional paper links, period summaries, and an annual activity heatmap.
- Added biweekly capacity planning for 1–15 and 16–end-of-month periods.
- Added paper allocations and blocked-time allocations for Teaching, Conference, Holiday, and Administrative commitments.
- Added FlowSavvy tracking, monthly and annual planning views, and planned-versus-actual research comparisons using 1 planned day = 8 hours.
- Added an executive dashboard with current paper, workload, planning, and research-priority indicators.
- Added cross-module annual analytics, monthly workload summaries, and cumulative Google Scholar citation yield relative to matched tracked paper hours.
- Added Supabase Row Level Security with owner-only access for the current beta.
- Added production deployment through Netlify with the custom domain [dashboard.bgonzalezbustamante.com](https://dashboard.bgonzalezbustamante.com).
- Adopted release codenames generated with the [OCPSG Benchmarking LLMs Release Name Generator](https://ocpsg-benchmarking-llms.github.io/release-name-generator/).

### Code changes

`papers`

- Added paper workspaces, milestones, history, presentations, notes, links, and citation snapshots.
- Added workflow statuses and revision-round tracking.
- Added paper-hour totals derived from linked work sessions.
- Added archiving rather than deletion.

`working hours`

- Added daily logs with coffee counts.
- Added manual work sessions with activity labels, locations, optional paper links, and protected Break handling.
- Added overlap validation and same-day session constraints.
- Added day, week, month, and year analytics.
- Added annual GitHub-style working-hours heatmap.

`biweekly planning`

- Added half-month planning periods.
- Added 5-, 10-, and 15-day paper allocations.
- Added blocked-time allocations for Teaching, Conference, Holiday, and Administrative commitments.
- Added FlowSavvy state and timestamps.
- Added monthly and annual planning views.
- Added planned-versus-actual research comparisons using an 8-hour planned working day.

`dashboard and analytics`

- Added executive indicators for active papers, working hours, current planning, and research priorities.
- Added annual cross-module summaries and monthly workload visualisation.
- Added cumulative citation yield using the latest Google Scholar snapshot for papers with matched tracked hours.
- Kept citation databases source-specific rather than combining Google Scholar, Scopus, and Web of Science counts.

`authentication, database, and production`

- Added Supabase Auth and protected routes.
- Added Row Level Security policies and authenticated CRUD permissions.
- Added automatic timestamps and validation triggers.
- Added `.env.example` while keeping local environment values outside version control.
- Added production deployment through Netlify and the custom domain:
  - [dashboard.bgonzalezbustamante.com](https://dashboard.bgonzalezbustamante.com)
- Fixed the production logout redirect so signed-out users return to the canonical custom domain rather than the Netlify branch-deploy URL.

### Notes

- This release is a single-owner beta intended for active use and testing.
- Collaboration and paper-level coauthor permissions are deferred to Phase F.
- Application data are stored in Supabase and are not committed to the repository.
- Citation counts remain source-specific.
- Citation yield uses Google Scholar only and is a descriptive cumulative indicator, not a causal measure of research productivity.
- The web application remains authenticated even if the source-code repository is public.
- Institutional branding assets remain subject to their respective rights and are not covered by any repository licence.

### Roadmap

- Add reproducible Supabase schema migrations and local project configuration.
- Add Phase F collaboration, coauthor access, and paper-level permissions.

---
