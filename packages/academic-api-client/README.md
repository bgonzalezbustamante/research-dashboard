# @bgonzalezbustamante/academic-api-client

Typed client, dependency-free fetch transport and strict runtime validators for the **Research Dashboard Academic API (Public RPC v1)**: the curated, anonymous Supabase RPCs documented at [dashboard.bgonzalezbustamante.com/api](https://dashboard.bgonzalezbustamante.com/api).

The package is developed inside Research Dashboard (`packages/academic-api-client/`) and published to npm for downstream sites. Authenticated Dashboard pages must not use it to access their own database.

## Install

```bash
npm install @bgonzalezbustamante/academic-api-client@beta
```

Node.js 22 or later, or any runtime with `fetch`. The package has no runtime dependencies.

## Quick start

```ts
import {
  createAcademicApiClient,
  createFetchTransport,
} from '@bgonzalezbustamante/academic-api-client'

const academicApi = createAcademicApiClient(
  createFetchTransport({
    url: process.env.NEXT_PUBLIC_SUPABASE_URL!,
    publishableKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  })
)

const papers = await academicApi.listPublicPapers()
```

Use the Research Dashboard project URL and its **publishable** key, never a secret or service-role key. Anonymous callers can only execute the twenty-one Public RPC v1 functions.

`createFetchTransport` POSTs to `<url>/rest/v1/rpc/<name>` with the publishable key, so a site does not need `@supabase/supabase-js`. A supabase-js client also works as a transport, because it exposes the same `rpc()` method:

```ts
const academicApi = createAcademicApiClient(supabase)
```

## Next.js with ISR on Netlify

Pass Next's fetch cache options through `init`, so each Academic API response is cached and refreshed in the background:

```ts
// lib/academic-api.ts
import {
  createAcademicApiClient,
  createFetchTransport,
} from '@bgonzalezbustamante/academic-api-client'

export const academicApi = createAcademicApiClient(
  createFetchTransport({
    url: process.env.NEXT_PUBLIC_SUPABASE_URL!,
    publishableKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    init: { next: { revalidate: 3600 } },
  })
)
```

```ts
// app/publications/page.tsx
export const revalidate = 3600
```

A change in the Dashboard then appears on the site within the revalidation window, without a rebuild. On Netlify this uses the Next.js runtime's server functions. Every response is validated before it is returned, and a validation error throws `AcademicApiValidationError`. Catch it where the section is rendered, and either hide the section or show the last good data: never render an unvalidated payload.

## Collections and Project publications

Each site keeps its own selection of publications through a **collection** slug. `list_public_collection_publications()` lists every collection's publications: the Owner's own Public Papers (`authorship = 'own'`) and the Public external publications by other authors that the Owner curates (`authorship = 'external'`). A publication appears once for each collection it belongs to:

```ts
import {
  filterCollectionPublications,
  sortPublicationsByDate,
} from '@bgonzalezbustamante/academic-api-client'

const rows = await academicApi.listPublicCollectionPublications()
const publications = sortPublicationsByDate(
  filterCollectionPublications(rows, 'obpex')
)
```

Pass `'own'` or `'external'` as a third argument to keep one authorship only. `list_public_external_publications()` still returns every Public external publication with its `collection_slugs`, and `filterExternalPublicationsByCollection()` selects from it, for sites that show only other people's papers.

`listPublicExternalPublicationDetails()` adds the optional details of the external publications: citation, abstract, publication index, and preprint, code and dataset links. Join it to the feeds by slug. Every field except `slug` is `null` until the Owner fills it in:

```ts
const details = new Map(
  (await academicApi.listPublicExternalPublicationDetails()).map((row) => [
    row.slug,
    row,
  ])
)

const abstract = details.get(publication.publication_slug)?.abstract ?? null
```

The details come from a separate operation because earlier versions of this package reject a feed with a field they do not know.

For a Project page, `list_public_project_publications()` lists the Owner's own Public Papers (`authorship = 'own'`) and the Public external publications linked to each public Project (`authorship = 'external'`):

```ts
import { filterProjectPublications } from '@bgonzalezbustamante/academic-api-client'

const rows = await academicApi.listPublicProjectPublications()
const external = filterProjectPublications(rows, 'project-slug', 'external')
```

Collection slugs become public once a collection holds a Public publication; collection names and descriptions stay private, so each site labels its own section.

## Document verification

The document registry answers one record at a time, for a caller that already has the identifier: there is no listing. `getPublicSignedDocument(code)` returns a document signed with the signing tool by the 32-character code printed in its QR code, and `getPublicLegacyDocument(slug)` returns a historical record by the last segment of its original `/validation/docs/` address. Both return `null` for an unknown code or slug.

```ts
const document = await academicApi.getPublicSignedDocument(code)

if (document?.status === 'revoked') {
  // show the revocation date and note instead of a valid record
}
```

`sha256` is the SHA-256 of the final PDF bytes, so a site can compare a PDF the visitor holds without uploading it. `getPublicSignedDocumentBySha256(sha256)` looks a document up from the PDF alone: hash the file on the visitor's device (Web Crypto), send only the 64-character hash, and get the same record, or `null` for an unknown hash. Each PDF is registered at most once. A malformed hash throws before any request is made. A verification page should not cache these lookups for long, so that a revocation shows at once: pass `init: { cache: 'no-store' }` to `createFetchTransport()`.

## Versioning

The package version is independent of the Dashboard's. During beta, every release takes the next minor version with `-beta.1`: `0.1.0-beta.1`, `0.2.0-beta.1`, `0.3.0-beta.1` and so on, published on the `beta` tag. When the package moves to release candidates, it follows the same policy as Research Dashboard: the target version stays fixed and only the counter rises. `PUBLIC_RPC_VERSION` exports the contract version the package validates against.

## Responsibilities

The package provides:

- canonical TypeScript resource types;
- strict runtime validators with field-level diagnostics;
- a transport-agnostic client for the twenty-one Public RPC v1 operations, plus a dependency-free fetch transport;
- pure helpers for filtering by collection or Project and sorting by date;
- generated contract metadata derived from `lib/academic-api-contract.json`.

## Contract ownership

`lib/academic-api-contract.json` remains authoritative for:

- RPC names;
- top-level public field names;
- parameter names;
- controlled vocabularies.

Run:

```bash
npm run generate:academic-api-client
```

after deliberately changing the manifest. The generated `src/contract.generated.ts` file must be committed.

`npm run check:academic-api-client` verifies that generated metadata is current, compiles the TypeScript client, and runs runtime-validation regression tests.

## Validation philosophy

Payloads are validated without coercion. Unexpected keys, wrong primitive types, malformed dates, invalid URLs, unknown controlled values and resource-specific invariant violations fail explicitly.

Work analytics intentionally follows the strict approach first proven in `weekly-penguin-timeline`: the requested year must match, dates must be real and unique, daily metrics must be non-negative integers, and the response must contain the complete 365/366-day calendar year.

Teaching settings validate the singleton owner-level `teaching_season_active` boolean without exposing the settings table.

Software validation enforces controlled metadata values, valid start/end lifecycle years, and the privacy invariant that `repository_url` must be null when `repository_visibility` is `private`, even when the software profile itself is public.

Public availability uses the same fail-closed philosophy: ranges must be real dates within the requested year, use a controlled type, have a valid start/end order, and avoid duplicate identical ranges. The type `unavailable` is reserved: Research Dashboard no longer returns it, and the client still accepts it.

External and project publication validation requires lowercase hyphenated slugs, unique Project and collection slugs per row, a publication date in the publication year, HTTP(S) URLs, and the controlled language and `publication-authorship` (`own`, `external`) values. External publication slugs must also be unique within the `list_public_external_publications()` response, and each project publication row must carry a valid `publication_slug`; the live producer check cross-checks those rows against the Paper and external publication feeds.

## Portability

The package has no runtime dependency on Supabase. `createAcademicApiClient()` accepts a minimal object with an `rpc()` method: the bundled `createFetchTransport()` or a normal public Supabase client.

That boundary keeps extraction into a standalone package possible later without coupling the implementation to Research Dashboard's authenticated application code.
