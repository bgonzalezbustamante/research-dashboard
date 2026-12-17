import {
  CONTROLLED_VOCABULARIES,
  RPC_FIELDS,
  WORK_ANALYTICS_DAY_FIELDS,
} from './contract.generated.js'
import type {
  ConferencePresentationType,
  PaperLanguage,
  ProjectRole,
  ProjectStatus,
  RepositoryVisibility,
  SoftwareCategory,
  SoftwareDevelopmentStage,
  SoftwareStatus,
  LegacyFingerprintAlgorithm,
  SignedDocumentStatus,
  PublicLegacyDocument,
  PublicSignedDocument,
  PublicAvailabilityItem,
  PublicPaperMilestone,
  PublicPlanningAllocation,
  PublicAvailabilityType,
  PublicCalendarSettings,
  PublicConferencePresentation,
  PublicPaper,
  PublicPaperDetail,
  PublicProject,
  PublicExternalPublication,
  PublicExternalPublicationDetails,
  PublicCollectionPublication,
  PublicProjectPublication,
  PublicSoftwareItem,
  PublicTeachingItem,
  PublicTeachingSettings,
  PublicWorkAnalytics,
  PublicWorkDay,
  PublicationIndex,
  TeachingLevel,
  TeachingRole,
} from './types.js'

type RecordValue =
  Record<string, unknown>

export class AcademicApiValidationError
  extends Error {
  readonly path: string

  constructor(
    path: string,
    message: string
  ) {
    super(
      path
        ? `${path}: ${message}`
        : message
    )
    this.name =
      'AcademicApiValidationError'
    this.path = path
  }
}

function fail(
  path: string,
  message: string
): never {
  throw new AcademicApiValidationError(
    path,
    message
  )
}

function isRecord(
  value: unknown
): value is RecordValue {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value)
  )
}

function assertRecord(
  value: unknown,
  path: string
): asserts value is RecordValue {
  if (!isRecord(value)) {
    fail(
      path,
      'expected an object'
    )
  }
}

function assertExactKeys(
  value: RecordValue,
  expected: readonly string[],
  path: string
) {
  const actual =
    Object.keys(value).sort()
  const wanted =
    [...expected].sort()

  if (
    actual.length !== wanted.length ||
    actual.some(
      (key, index) =>
        key !== wanted[index]
    )
  ) {
    fail(
      path,
      `unexpected object shape; expected keys [${wanted.join(', ')}], received [${actual.join(', ')}]`
    )
  }
}

function assertString(
  value: unknown,
  path: string,
  {
    nonEmpty = true,
  }: {
    nonEmpty?: boolean
  } = {}
): asserts value is string {
  if (typeof value !== 'string') {
    fail(path, 'expected a string')
  }

  if (
    nonEmpty &&
    value.trim().length === 0
  ) {
    fail(
      path,
      'expected a non-empty string'
    )
  }
}

function assertNullableString(
  value: unknown,
  path: string
): asserts value is string | null {
  if (value === null) {
    return
  }

  assertString(
    value,
    path,
    { nonEmpty: false }
  )
}

function assertBoolean(
  value: unknown,
  path: string
): asserts value is boolean {
  if (typeof value !== 'boolean') {
    fail(path, 'expected a boolean')
  }
}

function assertFiniteNumber(
  value: unknown,
  path: string
): asserts value is number {
  if (
    typeof value !== 'number' ||
    !Number.isFinite(value)
  ) {
    fail(
      path,
      'expected a finite number'
    )
  }
}

function assertInteger(
  value: unknown,
  path: string
): asserts value is number {
  assertFiniteNumber(value, path)

  if (!Number.isInteger(value)) {
    fail(path, 'expected an integer')
  }
}

function assertNonNegativeInteger(
  value: unknown,
  path: string
): asserts value is number {
  assertInteger(value, path)

  if (value < 0) {
    fail(
      path,
      'expected a non-negative integer'
    )
  }
}

function assertNonNegativeFiniteNumber(
  value: unknown,
  path: string
): asserts value is number {
  assertFiniteNumber(value, path)

  if (value < 0) {
    fail(
      path,
      'expected a non-negative number'
    )
  }
}

function assertNullableInteger(
  value: unknown,
  path: string
): asserts value is number | null {
  if (value === null) {
    return
  }

  assertInteger(value, path)
}

function assertIsoDate(
  value: unknown,
  path: string
): asserts value is string {
  assertString(value, path)

  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(
      value
    )
  ) {
    fail(
      path,
      'expected a valid YYYY-MM-DD calendar date'
    )
  }

  const [
    year,
    month,
    day,
  ] = value
    .split('-')
    .map(Number)

  const date =
    new Date(
      Date.UTC(
        year,
        month - 1,
        day
      )
    )

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !==
      month - 1 ||
    date.getUTCDate() !== day
  ) {
    fail(
      path,
      'expected a valid YYYY-MM-DD calendar date'
    )
  }
}

function assertNullableIsoDate(
  value: unknown,
  path: string
): asserts value is string | null {
  if (value === null) {
    return
  }

  assertIsoDate(value, path)
}

function assertHttpUrl(
  value: unknown,
  path: string
): asserts value is string {
  assertString(value, path)

  let parsed: URL

  try {
    parsed = new URL(value)
  } catch {
    fail(
      path,
      'expected an absolute HTTP(S) URL'
    )
  }

  if (
    parsed.protocol !== 'http:' &&
    parsed.protocol !== 'https:'
  ) {
    fail(
      path,
      'expected an absolute HTTP(S) URL'
    )
  }
}

function assertNullableHttpUrl(
  value: unknown,
  path: string
): asserts value is string | null {
  if (value === null) {
    return
  }

  assertHttpUrl(value, path)
}

function assertStringArray(
  value: unknown,
  path: string,
  {
    unique = false,
    minLength = 0,
  }: {
    unique?: boolean
    minLength?: number
  } = {}
): asserts value is string[] {
  if (!Array.isArray(value)) {
    fail(path, 'expected an array')
  }

  value.forEach(
    (entry, index) =>
      assertString(
        entry,
        `${path}[${index}]`
      )
  )

  if (value.length < minLength) {
    fail(
      path,
      `expected at least ${minLength} item(s)`
    )
  }

  if (
    unique &&
    new Set(value).size !==
      value.length
  ) {
    fail(
      path,
      'expected unique values'
    )
  }
}

function assertControlledValue<
  TValue extends string,
>(
  value: unknown,
  allowed: readonly TValue[],
  path: string
): asserts value is TValue {
  assertString(value, path)

  if (
    !allowed.includes(
      value as TValue
    )
  ) {
    fail(
      path,
      `unexpected value "${value}"; expected one of [${allowed.join(', ')}]`
    )
  }
}

function assertNullableControlledValue<
  TValue extends string,
>(
  value: unknown,
  allowed: readonly TValue[],
  path: string
): asserts value is TValue | null {
  if (value === null) {
    return
  }

  assertControlledValue(
    value,
    allowed,
    path
  )
}

function parseArray<T>(
  value: unknown,
  path: string,
  parser: (
    entry: unknown,
    path: string
  ) => T
): T[] {
  if (!Array.isArray(value)) {
    fail(path, 'expected an array')
  }

  return value.map(
    (entry, index) =>
      parser(
        entry,
        `${path}[${index}]`
      )
  )
}

function parsePaperBase(
  value: unknown,
  fields: readonly string[],
  path: string
): PublicPaper {
  assertRecord(value, path)
  assertExactKeys(
    value,
    fields,
    path
  )

  assertString(
    value.slug,
    `${path}.slug`
  )
  assertString(
    value.title,
    `${path}.title`
  )
  assertStringArray(
    value.authors,
    `${path}.authors`
  )
  assertNullableString(
    value.abstract,
    `${path}.abstract`
  )
  assertNullableString(
    value.venue,
    `${path}.venue`
  )
  assertNullableIsoDate(
    value.publication_date,
    `${path}.publication_date`
  )

  for (const field of [
    'doi_url',
    'publication_url',
    'preprint_url',
    'github_url',
    'dataset_url',
    'project_url',
    'si_file_url',
  ] as const) {
    assertNullableHttpUrl(
      value[field],
      `${path}.${field}`
    )
  }

  assertBoolean(
    value.featured,
    `${path}.featured`
  )
  assertNullableControlledValue<PublicationIndex>(
    value.publication_index,
    CONTROLLED_VOCABULARIES[
      'publication-index'
    ],
    `${path}.publication_index`
  )
  assertNullableControlledValue<PaperLanguage>(
    value.language,
    CONTROLLED_VOCABULARIES[
      'paper-language'
    ],
    `${path}.language`
  )

  if (
    value.google_scholar_citations !==
    null
  ) {
    assertNonNegativeInteger(
      value.google_scholar_citations,
      `${path}.google_scholar_citations`
    )
  }

  assertNullableIsoDate(
    value.google_scholar_citations_captured_on,
    `${path}.google_scholar_citations_captured_on`
  )

  const citationsPresent =
    value.google_scholar_citations !==
    null
  const capturedOnPresent =
    value.google_scholar_citations_captured_on !==
    null

  if (
    citationsPresent !==
    capturedOnPresent
  ) {
    fail(
      path,
      'google_scholar_citations and google_scholar_citations_captured_on must both be null or both be present'
    )
  }

  return value as unknown as PublicPaper
}

export function parsePublicPaperList(
  payload: unknown
): PublicPaper[] {
  return parseArray(
    payload,
    'list_public_papers response',
    (value, path) =>
      parsePaperBase(
        value,
        RPC_FIELDS.list_public_papers,
        path
      )
  )
}

export function parsePublicPaperDetailResponse(
  payload: unknown
): PublicPaperDetail | null {
  const rows =
    parseArray(
      payload,
      'get_public_paper response',
      (value, path) => {
        parsePaperBase(
          value,
          RPC_FIELDS.get_public_paper,
          path
        )

        const record =
          value as RecordValue

        for (const field of [
          'citation',
          'highlight_text',
          'highlight_image_filename',
          'highlight_image_alt',
          'highlight_image_caption',
        ] as const) {
          assertNullableString(
            record[field],
            `${path}.${field}`
          )
        }

        return value as unknown as PublicPaperDetail
      }
    )

  if (rows.length > 1) {
    fail(
      'get_public_paper response',
      'expected zero or one row'
    )
  }

  return rows[0] ?? null
}

export function parsePublicConferencePresentation(
  value: unknown,
  path =
    'conference presentation'
): PublicConferencePresentation {
  assertRecord(value, path)
  assertExactKeys(
    value,
    RPC_FIELDS.list_public_conference_presentations,
    path
  )

  assertString(
    value.event_name,
    `${path}.event_name`
  )
  assertString(
    value.event_short_name,
    `${path}.event_short_name`
  )
  assertNullableString(
    value.location,
    `${path}.location`
  )
  assertIsoDate(
    value.presentation_date,
    `${path}.presentation_date`
  )
  assertIsoDate(
    value.start_date,
    `${path}.start_date`
  )
  assertIsoDate(
    value.end_date,
    `${path}.end_date`
  )

  if (
    value.presentation_date !==
    value.start_date
  ) {
    fail(
      `${path}.presentation_date`,
      'must equal start_date while the deprecated compatibility alias remains in Public RPC v1'
    )
  }

  if (
    value.end_date <
    value.start_date
  ) {
    fail(
      `${path}.end_date`,
      'must be on or after start_date'
    )
  }

  assertBoolean(
    value.personal_attendance,
    `${path}.personal_attendance`
  )
  assertBoolean(
    value.involves_trip,
    `${path}.involves_trip`
  )

  if (
    value.involves_trip &&
    !value.personal_attendance
  ) {
    fail(
      `${path}.involves_trip`,
      'requires personal_attendance to be true'
    )
  }

  assertNullableString(
    value.presentation_title,
    `${path}.presentation_title`
  )
  assertStringArray(
    value.authors,
    `${path}.authors`
  )
  assertControlledValue<ConferencePresentationType>(
    value.presentation_type,
    CONTROLLED_VOCABULARIES[
      'conference-presentation-type'
    ],
    `${path}.presentation_type`
  )
  assertNullableHttpUrl(
    value.url,
    `${path}.url`
  )

  return value as unknown as PublicConferencePresentation
}

export function parsePublicConferenceList(
  payload: unknown
): PublicConferencePresentation[] {
  return parseArray(
    payload,
    'list_public_conference_presentations response',
    parsePublicConferencePresentation
  )
}

function parsePublicProject(
  value: unknown,
  path: string
): PublicProject {
  assertRecord(value, path)
  assertExactKeys(
    value,
    RPC_FIELDS.list_public_projects,
    path
  )

  for (const field of [
    'slug',
    'short_title',
    'title',
    'abstract',
    'funder',
  ] as const) {
    assertString(
      value[field],
      `${path}.${field}`
    )
  }

  assertNullableControlledValue<ProjectRole>(
    value.role,
    CONTROLLED_VOCABULARIES[
      'project-role'
    ],
    `${path}.role`
  )
  assertNullableString(
    value.funder_note,
    `${path}.funder_note`
  )
  assertNullableHttpUrl(
    value.url,
    `${path}.url`
  )
  assertNullableInteger(
    value.start_year,
    `${path}.start_year`
  )
  assertNullableInteger(
    value.end_year,
    `${path}.end_year`
  )

  const startYear =
    value.start_year as
      | number
      | null
  const endYear =
    value.end_year as
      | number
      | null

  for (const [
    field,
    year,
  ] of [
    [
      'start_year',
      startYear,
    ],
    [
      'end_year',
      endYear,
    ],
  ] as const) {
    if (
      year !== null &&
      (
        year < 1000 ||
        year > 9999
      )
    ) {
      fail(
        `${path}.${field}`,
        'expected a year from 1000 through 9999'
      )
    }
  }

  if (
    startYear !== null &&
    endYear !== null &&
    endYear <
      startYear
  ) {
    fail(
      `${path}.end_year`,
      'must be greater than or equal to start_year'
    )
  }

  assertControlledValue<ProjectStatus>(
    value.status,
    CONTROLLED_VOCABULARIES[
      'project-status'
    ],
    `${path}.status`
  )
  assertBoolean(
    value.featured,
    `${path}.featured`
  )
  assertNullableString(
    value.project_image_filename,
    `${path}.project_image_filename`
  )
  assertNullableString(
    value.funder_image_filename,
    `${path}.funder_image_filename`
  )
  assertStringArray(
    value.publication_slugs,
    `${path}.publication_slugs`,
    { unique: true }
  )

  const presentations =
    parseArray(
      value.conference_presentations,
      `${path}.conference_presentations`,
      parsePublicConferencePresentation
    )

  return {
    ...(value as unknown as Omit<
      PublicProject,
      'conference_presentations'
    >),
    conference_presentations:
      presentations,
  }
}

export function parsePublicProjectList(
  payload: unknown
): PublicProject[] {
  return parseArray(
    payload,
    'list_public_projects response',
    parsePublicProject
  )
}

export function parsePublicProjectDetailResponse(
  payload: unknown
): PublicProject | null {
  const rows =
    parseArray(
      payload,
      'get_public_project response',
      parsePublicProject
    )

  if (rows.length > 1) {
    fail(
      'get_public_project response',
      'expected zero or one row'
    )
  }

  return rows[0] ?? null
}

// Row rules shared by the Project and collection publication feeds: every
// field except the grouping slug (project_slug or collection_slug).
function assertGroupedPublicationFields(
  value: Record<string, unknown>,
  path: string
) {
  assertControlledValue(
    value.authorship,
    CONTROLLED_VOCABULARIES[
      'publication-authorship'
    ],
    `${path}.authorship`
  )

  assertString(
    value.publication_slug,
    `${path}.publication_slug`
  )

  assertString(
    value.title,
    `${path}.title`
  )

  assertStringArray(
    value.authors,
    `${path}.authors`,
    {
      minLength: 1,
    }
  )

  assertNullableString(
    value.venue,
    `${path}.venue`
  )

  assertNullableIsoDate(
    value.publication_date,
    `${path}.publication_date`
  )

  assertNullableInteger(
    value.publication_year,
    `${path}.publication_year`
  )

  if (
    value.authorship ===
      'external' &&
    value.publication_year === null
  ) {
    fail(
      `${path}.publication_year`,
      'required for external publications'
    )
  }

  if (
    value.publication_date !== null &&
    value.publication_year !==
      Number(
        value.publication_date.slice(
          0,
          4
        )
      )
  ) {
    fail(
      `${path}.publication_year`,
      'must match the publication_date year'
    )
  }

  if (
    value.authorship === 'own' &&
    value.publication_date === null &&
    value.publication_year !== null
  ) {
    fail(
      `${path}.publication_year`,
      'must be null when an own publication has no publication_date'
    )
  }

  assertNullableHttpUrl(
    value.doi_url,
    `${path}.doi_url`
  )

  assertNullableHttpUrl(
    value.publication_url,
    `${path}.publication_url`
  )

  assertNullableControlledValue(
    value.language,
    CONTROLLED_VOCABULARIES[
      'paper-language'
    ],
    `${path}.language`
  )
}

function parsePublicProjectPublication(
  value: unknown,
  path: string
): PublicProjectPublication {
  assertRecord(value, path)
  assertExactKeys(
    value,
    RPC_FIELDS.list_public_project_publications,
    path
  )

  assertString(
    value.project_slug,
    `${path}.project_slug`
  )

  assertGroupedPublicationFields(
    value,
    path
  )

  return value as unknown as PublicProjectPublication
}

export function parsePublicProjectPublicationList(
  payload: unknown
): PublicProjectPublication[] {
  return parseArray(
    payload,
    'list_public_project_publications response',
    parsePublicProjectPublication
  )
}

const publicSlugPattern =
  /^[a-z0-9]+(?:-[a-z0-9]+)*$/

function assertPublicSlug(
  value: unknown,
  path: string
): asserts value is string {
  assertString(value, path)

  if (
    !publicSlugPattern.test(
      value
    )
  ) {
    fail(
      path,
      'expected a lowercase hyphenated slug'
    )
  }
}

function parsePublicExternalPublication(
  value: unknown,
  path: string
): PublicExternalPublication {
  assertRecord(value, path)
  assertExactKeys(
    value,
    RPC_FIELDS.list_public_external_publications,
    path
  )

  assertPublicSlug(
    value.slug,
    `${path}.slug`
  )

  assertString(
    value.title,
    `${path}.title`
  )

  assertStringArray(
    value.authors,
    `${path}.authors`,
    {
      minLength: 1,
    }
  )

  assertNullableString(
    value.venue,
    `${path}.venue`
  )

  assertNullableIsoDate(
    value.publication_date,
    `${path}.publication_date`
  )

  assertInteger(
    value.publication_year,
    `${path}.publication_year`
  )

  if (
    value.publication_date !== null &&
    value.publication_year !==
      Number(
        value.publication_date.slice(
          0,
          4
        )
      )
  ) {
    fail(
      `${path}.publication_year`,
      'must match the publication_date year'
    )
  }

  assertNullableHttpUrl(
    value.doi_url,
    `${path}.doi_url`
  )

  assertNullableHttpUrl(
    value.publication_url,
    `${path}.publication_url`
  )

  assertNullableControlledValue(
    value.language,
    CONTROLLED_VOCABULARIES[
      'paper-language'
    ],
    `${path}.language`
  )

  assertStringArray(
    value.project_slugs,
    `${path}.project_slugs`,
    {
      unique: true,
    }
  )

  assertStringArray(
    value.collection_slugs,
    `${path}.collection_slugs`,
    {
      unique: true,
    }
  )

  value.collection_slugs.forEach(
    (slug, index) =>
      assertPublicSlug(
        slug,
        `${path}.collection_slugs[${index}]`
      )
  )

  return value as unknown as PublicExternalPublication
}

export function parsePublicExternalPublicationList(
  payload: unknown
): PublicExternalPublication[] {
  const rows =
    parseArray(
      payload,
      'list_public_external_publications response',
      parsePublicExternalPublication
    )

  const slugs =
    rows.map(
      (row) => row.slug
    )

  if (
    new Set(slugs).size !==
    slugs.length
  ) {
    fail(
      'list_public_external_publications response',
      'expected unique slugs'
    )
  }

  return rows
}

function parsePublicExternalPublicationDetails(
  value: unknown,
  path: string
): PublicExternalPublicationDetails {
  assertRecord(value, path)
  assertExactKeys(
    value,
    RPC_FIELDS.list_public_external_publication_details,
    path
  )

  assertPublicSlug(
    value.slug,
    `${path}.slug`
  )

  for (const field of [
    'citation',
    'abstract',
  ] as const) {
    if (value[field] !== null) {
      assertString(
        value[field],
        `${path}.${field}`
      )
    }
  }

  assertNullableControlledValue<PublicationIndex>(
    value.publication_index,
    CONTROLLED_VOCABULARIES[
      'publication-index'
    ],
    `${path}.publication_index`
  )

  for (const field of [
    'preprint_url',
    'github_url',
    'dataset_url',
  ] as const) {
    assertNullableHttpUrl(
      value[field],
      `${path}.${field}`
    )
  }

  return value as unknown as PublicExternalPublicationDetails
}

export function parsePublicExternalPublicationDetailsList(
  payload: unknown
): PublicExternalPublicationDetails[] {
  const rows =
    parseArray(
      payload,
      'list_public_external_publication_details response',
      parsePublicExternalPublicationDetails
    )

  const slugs =
    rows.map(
      (row) => row.slug
    )

  if (
    new Set(slugs).size !==
    slugs.length
  ) {
    fail(
      'list_public_external_publication_details response',
      'expected unique slugs'
    )
  }

  return rows
}

function parsePublicCollectionPublication(
  value: unknown,
  path: string
): PublicCollectionPublication {
  assertRecord(value, path)
  assertExactKeys(
    value,
    RPC_FIELDS.list_public_collection_publications,
    path
  )

  assertPublicSlug(
    value.collection_slug,
    `${path}.collection_slug`
  )

  assertGroupedPublicationFields(
    value,
    path
  )

  return value as unknown as PublicCollectionPublication
}

export function parsePublicCollectionPublicationList(
  payload: unknown
): PublicCollectionPublication[] {
  const rows =
    parseArray(
      payload,
      'list_public_collection_publications response',
      parsePublicCollectionPublication
    )

  const keys =
    rows.map(
      (row) =>
        `${row.collection_slug}\u0000${row.authorship}\u0000${row.publication_slug}`
    )

  if (
    new Set(keys).size !==
    keys.length
  ) {
    fail(
      'list_public_collection_publications response',
      'expected each publication once per collection'
    )
  }

  return rows
}

function parsePublicTeachingItem(
  value: unknown,
  path: string
): PublicTeachingItem {
  assertRecord(value, path)
  assertExactKeys(
    value,
    RPC_FIELDS.list_public_teaching,
    path
  )

  assertNullableString(
    value.slug,
    `${path}.slug`
  )

  for (const field of [
    'name',
    'institution',
    'summary',
  ] as const) {
    assertString(
      value[field],
      `${path}.${field}`
    )
  }

  assertNullableControlledValue<TeachingRole>(
    value.role,
    CONTROLLED_VOCABULARIES[
      'teaching-role'
    ],
    `${path}.role`
  )
  assertInteger(
    value.start_year,
    `${path}.start_year`
  )

  if (
    value.start_year < 1900 ||
    value.start_year > 2100
  ) {
    fail(
      `${path}.start_year`,
      'expected a year from 1900 through 2100'
    )
  }

  assertNullableInteger(
    value.end_year,
    `${path}.end_year`
  )
  assertBoolean(
    value.is_current,
    `${path}.is_current`
  )

  if (
    value.is_current &&
    value.end_year !== null
  ) {
    fail(
      `${path}.end_year`,
      'must be null when is_current is true'
    )
  }

  if (
    !value.is_current &&
    value.end_year === null
  ) {
    fail(
      `${path}.end_year`,
      'must be present when is_current is false'
    )
  }

  if (
    value.end_year !== null &&
    value.end_year <
      value.start_year
  ) {
    fail(
      `${path}.end_year`,
      'must be greater than or equal to start_year'
    )
  }

  assertStringArray(
    value.levels,
    `${path}.levels`,
    {
      unique: true,
      minLength: 1,
    }
  )

  if (value.levels.length > 3) {
    fail(
      `${path}.levels`,
      'expected at most 3 values'
    )
  }

  value.levels.forEach(
    (level, index) =>
      assertControlledValue<TeachingLevel>(
        level,
        CONTROLLED_VOCABULARIES[
          'teaching-level'
        ],
        `${path}.levels[${index}]`
      )
  )

  assertInteger(
    value.times_taught,
    `${path}.times_taught`
  )

  if (value.times_taught < 1) {
    fail(
      `${path}.times_taught`,
      'expected an integer of at least 1'
    )
  }

  assertNonNegativeInteger(
    value.student_count,
    `${path}.student_count`
  )
  assertNullableString(
    value.course_image_filename,
    `${path}.course_image_filename`
  )

  return value as unknown as PublicTeachingItem
}

function parsePublicSoftwareItem(
  value: unknown,
  fields: readonly string[],
  path: string
): PublicSoftwareItem {
  assertRecord(value, path)
  assertExactKeys(
    value,
    fields,
    path
  )

  for (const field of [
    'slug',
    'name',
    'short_description',
  ] as const) {
    assertString(
      value[field],
      `${path}.${field}`
    )
  }

  assertControlledValue<SoftwareCategory>(
    value.category,
    CONTROLLED_VOCABULARIES[
      'software-category'
    ],
    `${path}.category`
  )

  assertNullableString(
    value.current_version,
    `${path}.current_version`
  )

  assertControlledValue<SoftwareDevelopmentStage>(
    value.development_stage,
    CONTROLLED_VOCABULARIES[
      'software-development-stage'
    ],
    `${path}.development_stage`
  )

  assertControlledValue<SoftwareStatus>(
    value.status,
    CONTROLLED_VOCABULARIES[
      'software-status'
    ],
    `${path}.status`
  )

  assertControlledValue<RepositoryVisibility>(
    value.repository_visibility,
    CONTROLLED_VOCABULARIES[
      'repository-visibility'
    ],
    `${path}.repository_visibility`
  )

  for (const field of [
    'repository_url',
    'production_url',
    'documentation_url',
  ] as const) {
    assertNullableHttpUrl(
      value[field],
      `${path}.${field}`
    )
  }

  if (
    value.repository_visibility ===
      'private' &&
    value.repository_url !== null
  ) {
    fail(
      `${path}.repository_url`,
      'must be null when repository_visibility is private'
    )
  }

  assertNullableInteger(
    value.start_year,
    `${path}.start_year`
  )
  assertNullableInteger(
    value.end_year,
    `${path}.end_year`
  )

  const startYear =
    value.start_year
  const endYear =
    value.end_year

  if (
    startYear !== null &&
    (
      startYear < 1000 ||
      startYear > 9999
    )
  ) {
    fail(
      `${path}.start_year`,
      'expected a year from 1000 through 9999'
    )
  }

  if (
    endYear !== null &&
    (
      endYear < 1000 ||
      endYear > 9999
    )
  ) {
    fail(
      `${path}.end_year`,
      'expected a year from 1000 through 9999'
    )
  }

  if (
    startYear !== null &&
    endYear !== null &&
    endYear < startYear
  ) {
    fail(
      `${path}.end_year`,
      'must be on or after start_year'
    )
  }

  assertBoolean(
    value.featured,
    `${path}.featured`
  )

  return value as unknown as PublicSoftwareItem
}

export function parsePublicSoftwareList(
  payload: unknown
): PublicSoftwareItem[] {
  return parseArray(
    payload,
    'list_public_software response',
    (value, path) =>
      parsePublicSoftwareItem(
        value,
        RPC_FIELDS.list_public_software,
        path
      )
  )
}

export function parsePublicSoftwareDetailResponse(
  payload: unknown
): PublicSoftwareItem | null {
  const rows =
    parseArray(
      payload,
      'get_public_software response',
      (value, path) =>
        parsePublicSoftwareItem(
          value,
          RPC_FIELDS.get_public_software,
          path
        )
    )

  if (rows.length > 1) {
    fail(
      'get_public_software response',
      'expected zero or one row'
    )
  }

  return rows[0] ?? null
}

const signedDocumentCodePattern =
  /^[0-9a-f]{32}$/

const sha256Pattern =
  /^[0-9a-f]{64}$/

const legacyDocumentSlugPattern =
  /^\d{4}-\d{2}-\d{2}-document$/

const legacyIssuedAtPattern =
  /^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2}))?$/

function assertPattern(
  value: unknown,
  pattern: RegExp,
  path: string,
  message: string
): asserts value is string {
  assertString(value, path)

  if (
    !pattern.test(
      value
    )
  ) {
    fail(
      path,
      message
    )
  }
}

function assertIsoTimestamp(
  value: unknown,
  path: string
): asserts value is string {
  if (value === null) {
    fail(
      path,
      'expected an ISO timestamp with a timezone'
    )
  }

  assertNullableIsoTimestamp(
    value,
    path
  )
}

function parsePublicSignedDocument(
  value: unknown,
  path: string
): PublicSignedDocument {
  assertRecord(value, path)
  assertExactKeys(
    value,
    RPC_FIELDS.get_public_signed_document,
    path
  )

  assertPattern(
    value.code,
    signedDocumentCodePattern,
    `${path}.code`,
    'expected 32 lowercase hexadecimal characters'
  )

  assertString(
    value.title,
    `${path}.title`
  )

  assertIsoTimestamp(
    value.issued_at,
    `${path}.issued_at`
  )

  assertPattern(
    value.sha256,
    sha256Pattern,
    `${path}.sha256`,
    'expected 64 lowercase hexadecimal characters'
  )

  assertControlledValue<SignedDocumentStatus>(
    value.status,
    CONTROLLED_VOCABULARIES[
      'document-status'
    ],
    `${path}.status`
  )

  assertIsoTimestamp(
    value.registered_at,
    `${path}.registered_at`
  )

  assertNullableIsoTimestamp(
    value.revoked_at,
    `${path}.revoked_at`
  )

  assertNullableString(
    value.revocation_note,
    `${path}.revocation_note`
  )

  if (
    value.status === 'revoked'
      ? value.revoked_at === null
      : value.revoked_at !== null ||
        value.revocation_note !== null
  ) {
    fail(
      `${path}.revoked_at`,
      'must be set exactly when the document is revoked'
    )
  }

  return {
    code: value.code,
    title: value.title,
    issued_at: value.issued_at,
    sha256: value.sha256,
    status: value.status,
    registered_at: value.registered_at,
    revoked_at: value.revoked_at,
    revocation_note: value.revocation_note,
  }
}

function parseSignedDocumentLookup(
  payload: unknown,
  label: string
): PublicSignedDocument | null {
  const rows =
    parseArray(
      payload,
      label,
      (value, path) =>
        parsePublicSignedDocument(
          value,
          path
        )
    )

  if (rows.length > 1) {
    fail(
      label,
      'expected zero or one row'
    )
  }

  return rows[0] ?? null
}

export function parsePublicSignedDocumentResponse(
  payload: unknown
): PublicSignedDocument | null {
  return parseSignedDocumentLookup(
    payload,
    'get_public_signed_document response'
  )
}

export function parsePublicSignedDocumentBySha256Response(
  payload: unknown
): PublicSignedDocument | null {
  return parseSignedDocumentLookup(
    payload,
    'get_public_signed_document_by_sha256 response'
  )
}

function parsePublicLegacyDocument(
  value: unknown,
  path: string
): PublicLegacyDocument {
  assertRecord(value, path)
  assertExactKeys(
    value,
    RPC_FIELDS.get_public_legacy_document,
    path
  )

  assertPattern(
    value.slug,
    legacyDocumentSlugPattern,
    `${path}.slug`,
    'expected a YYYY-MM-DD-document slug'
  )

  assertString(
    value.title,
    `${path}.title`
  )

  assertPattern(
    value.issued_at,
    legacyIssuedAtPattern,
    `${path}.issued_at`,
    'expected an ISO date or timestamp'
  )

  assertPattern(
    value.fingerprint,
    signedDocumentCodePattern,
    `${path}.fingerprint`,
    'expected 32 lowercase hexadecimal characters'
  )

  assertControlledValue<LegacyFingerprintAlgorithm>(
    value.fingerprint_algorithm,
    CONTROLLED_VOCABULARIES[
      'legacy-fingerprint-algorithm'
    ],
    `${path}.fingerprint_algorithm`
  )

  assertHttpUrl(
    value.original_url,
    `${path}.original_url`
  )

  return {
    slug: value.slug,
    title: value.title,
    issued_at: value.issued_at,
    fingerprint: value.fingerprint,
    fingerprint_algorithm: value.fingerprint_algorithm,
    original_url: value.original_url,
  }
}

export function parsePublicLegacyDocumentResponse(
  payload: unknown
): PublicLegacyDocument | null {
  const rows =
    parseArray(
      payload,
      'get_public_legacy_document response',
      (value, path) =>
        parsePublicLegacyDocument(
          value,
          path
        )
    )

  if (rows.length > 1) {
    fail(
      'get_public_legacy_document response',
      'expected zero or one row'
    )
  }

  return rows[0] ?? null
}

export function parsePublicTeachingList(
  payload: unknown
): PublicTeachingItem[] {
  return parseArray(
    payload,
    'list_public_teaching response',
    parsePublicTeachingItem
  )
}

export function parsePublicTeachingSettingsResponse(
  payload: unknown
): PublicTeachingSettings {
  const rows =
    parseArray(
      payload,
      'get_public_teaching_settings response',
      (value, path) => {
        assertRecord(
          value,
          path
        )
        assertExactKeys(
          value,
          RPC_FIELDS.get_public_teaching_settings,
          path
        )
        assertBoolean(
          value.teaching_season_active,
          `${path}.teaching_season_active`
        )

        return value as unknown as PublicTeachingSettings
      }
    )

  if (rows.length !== 1) {
    fail(
      'get_public_teaching_settings response',
      'expected exactly one row'
    )
  }

  return rows[0]
}

export function parsePublicCalendarSettingsResponse(
  payload: unknown
): PublicCalendarSettings {
  const rows =
    parseArray(
      payload,
      'get_public_calendar_settings response',
      (value, path) => {
        assertRecord(
          value,
          path
        )
        assertExactKeys(
          value,
          RPC_FIELDS.get_public_calendar_settings,
          path
        )
        assertBoolean(
          value.catholic_calendar_active,
          `${path}.catholic_calendar_active`
        )
        assertBoolean(
          value.stress_test_active,
          `${path}.stress_test_active`
        )

        return value as unknown as PublicCalendarSettings
      }
    )

  if (rows.length !== 1) {
    fail(
      'get_public_calendar_settings response',
      'expected exactly one row'
    )
  }

  return rows[0]
}


function assertNullableIsoTimestamp(
  value: unknown,
  path: string
): asserts value is string | null {
  if (value === null) {
    return
  }

  assertString(value, path)

  if (
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(value) ||
    !Number.isFinite(Date.parse(value))
  ) {
    fail(path, 'expected an ISO timestamp with a timezone')
  }
}

export function parsePublicPaperMilestoneList(
  payload: unknown
): PublicPaperMilestone[] {
  return parseArray(
    payload,
    'list_public_paper_milestones response',
    (value, path) => {
      assertRecord(value, path)
      assertExactKeys(
        value,
        RPC_FIELDS.list_public_paper_milestones,
        path
      )

      assertNullableIsoDate(value.target_date, `${path}.target_date`)
      assertNullableIsoDate(value.completed_on, `${path}.completed_on`)
      assertControlledValue(
        value.status,
        ['planned', 'completed', 'cancelled'] as const,
        `${path}.status`
      )
      assertNullableInteger(value.committed_days, `${path}.committed_days`)
      if (
        value.committed_days !== null &&
        ((value.committed_days as number) < 1 || (value.committed_days as number) > 15)
      ) {
        fail(`${path}.committed_days`, 'expected 1–15')
      }
      if (value.committed_days !== null && value.target_date === null) {
        fail(`${path}.target_date`, 'required for capacity-bearing milestones')
      }
      assertNullableString(value.paper_slug, `${path}.paper_slug`)
      if (value.paper_slug !== null) {
        assertString(value.paper_slug, `${path}.paper_slug`)
      }
      assertBoolean(value.flowsavvy_added, `${path}.flowsavvy_added`)
      assertNullableIsoTimestamp(value.flowsavvy_added_at, `${path}.flowsavvy_added_at`)
      if (value.flowsavvy_added !== (value.flowsavvy_added_at !== null)) {
        fail(`${path}.flowsavvy_added_at`, 'must be set exactly when FlowSavvy is added')
      }
      if (value.flowsavvy_added && value.committed_days === null) {
        fail(`${path}.flowsavvy_added`, 'requires committed days')
      }
      assertString(value.title, `${path}.title`)
      assertString(value.paper_title, `${path}.paper_title`)
      return value as unknown as PublicPaperMilestone
    }
  )
}

export function parsePublicPlanningAllocationList(
  payload: unknown
): PublicPlanningAllocation[] {
  return parseArray(
    payload,
    'list_public_planning_allocations response',
    (value, path) => {
      assertRecord(value, path)
      assertExactKeys(
        value,
        RPC_FIELDS.list_public_planning_allocations,
        path
      )
      assertIsoDate(value.period_start, `${path}.period_start`)
      assertIsoDate(value.period_end, `${path}.period_end`)
      if ((value.period_end as string) < (value.period_start as string)) {
        fail(`${path}.period_end`, 'must be on or after period_start')
      }
      assertControlledValue(value.allocation_type, ['paper', 'blocked'] as const, `${path}.allocation_type`)
      assertNullableControlledValue(
        value.blocked_type,
        ['teaching', 'conference', 'holiday', 'administrative'] as const,
        `${path}.blocked_type`
      )
      assertInteger(value.committed_days, `${path}.committed_days`)
      if ((value.committed_days as number) < 1 || (value.committed_days as number) > 15) {
        fail(`${path}.committed_days`, 'expected 1–15')
      }
      assertNullableString(value.paper_slug, `${path}.paper_slug`)
      if (value.paper_slug !== null) {
        assertString(value.paper_slug, `${path}.paper_slug`)
      }
      assertBoolean(value.superseded_by_milestone, `${path}.superseded_by_milestone`)
      if (value.allocation_type === 'paper' && value.blocked_type !== null) {
        fail(`${path}.blocked_type`, 'paper allocations cannot have a blocked category')
      }
      if (value.allocation_type === 'blocked' &&
          (value.blocked_type === null || value.paper_slug !== null || value.superseded_by_milestone)) {
        fail(`${path}.allocation_type`, 'blocked allocations require a category and cannot identify a Paper or be superseded')
      }
      return value as unknown as PublicPlanningAllocation
    }
  )
}

export function parsePublicAvailabilityList(
  payload: unknown,
  expectedYear: number
): PublicAvailabilityItem[] {
  const currentYear =
    new Date().getUTCFullYear()

  if (
    !Number.isInteger(
      expectedYear
    ) ||
    expectedYear < 2000 ||
    expectedYear >
      currentYear + 5
  ) {
    fail(
      'list_public_availability argument p_year',
      `expected an integer from 2000 through ${currentYear + 5}`
    )
  }

  const rows =
    parseArray(
      payload,
      'list_public_availability response',
      (value, path) => {
        assertRecord(
          value,
          path
        )
        assertExactKeys(
          value,
          RPC_FIELDS.list_public_availability,
          path
        )

        assertControlledValue<PublicAvailabilityType>(
          value.type,
          CONTROLLED_VOCABULARIES[
            'availability-type'
          ],
          `${path}.type`
        )
        assertIsoDate(
          value.start_date,
          `${path}.start_date`
        )
        assertIsoDate(
          value.end_date,
          `${path}.end_date`
        )

        const startDate =
          value.start_date as string
        const endDate =
          value.end_date as string

        assertString(
          value.label,
          `${path}.label`
        )

        if (
          endDate <
          startDate
        ) {
          fail(
            `${path}.end_date`,
            'must be on or after start_date'
          )
        }

        for (const field of [
          'start_date',
          'end_date',
        ] as const) {
          if (
            Number(
              (
                field ===
                  'start_date'
                  ? startDate
                  : endDate
              ).slice(
                0,
                4
              )
            ) !== expectedYear
          ) {
            fail(
              `${path}.${field}`,
              `falls outside requested year ${expectedYear}`
            )
          }
        }

        if (
          value.type ===
            'unavailable' &&
          value.label !==
            'Unavailable'
        ) {
          fail(
            `${path}.label`,
            'must be "Unavailable" for unavailable ranges'
          )
        }

        return value as unknown as PublicAvailabilityItem
      }
    )

  const seen =
    new Set<string>()

  for (const row of rows) {
    const key = [
      row.type,
      row.start_date,
      row.end_date,
      row.label,
    ].join('|')

    if (seen.has(key)) {
      fail(
        'list_public_availability response',
        `contains duplicate range ${key}`
      )
    }

    seen.add(key)
  }

  return rows
}

function daysInYear(
  year: number
) {
  return (
    Date.UTC(
      year + 1,
      0,
      1
    ) -
    Date.UTC(
      year,
      0,
      1
    )
  ) / 86400000
}

function parsePublicWorkDay(
  value: unknown,
  path: string,
  expectedYear: number
): PublicWorkDay {
  assertRecord(value, path)
  assertExactKeys(
    value,
    WORK_ANALYTICS_DAY_FIELDS,
    path
  )
  assertIsoDate(
    value.date,
    `${path}.date`
  )

  if (
    Number(
      value.date.slice(0, 4)
    ) !== expectedYear
  ) {
    fail(
      `${path}.date`,
      `falls outside requested year ${expectedYear}`
    )
  }

  assertNonNegativeInteger(
    value.net_minutes,
    `${path}.net_minutes`
  )
  assertNonNegativeInteger(
    value.coffee_count,
    `${path}.coffee_count`
  )

  return value as PublicWorkDay
}

export function parsePublicWorkAnalytics(
  payload: unknown,
  expectedYear: number
): PublicWorkAnalytics {
  if (
    !Number.isInteger(
      expectedYear
    ) ||
    expectedYear < 2000
  ) {
    fail(
      'get_public_work_analytics argument p_year',
      'expected an integer from 2000 onwards'
    )
  }

  assertRecord(
    payload,
    'get_public_work_analytics response'
  )
  assertExactKeys(
    payload,
    RPC_FIELDS.get_public_work_analytics,
    'get_public_work_analytics response'
  )

  if (
    payload.year !==
    expectedYear
  ) {
    fail(
      'get_public_work_analytics response.year',
      `returned ${String(payload.year)} instead of requested year ${expectedYear}`
    )
  }

  assertNonNegativeInteger(
    payload.average_net_minutes_per_working_day,
    'get_public_work_analytics response.average_net_minutes_per_working_day'
  )
  assertNonNegativeFiniteNumber(
    payload.average_coffees_per_working_day,
    'get_public_work_analytics response.average_coffees_per_working_day'
  )

  const days =
    parseArray(
      payload.days,
      'get_public_work_analytics response.days',
      (value, path) =>
        parsePublicWorkDay(
          value,
          path,
          expectedYear
        )
    )

  const seen =
    new Set<string>()

  for (const day of days) {
    if (seen.has(day.date)) {
      fail(
        'get_public_work_analytics response.days',
        `contains duplicate date ${day.date}`
      )
    }

    seen.add(day.date)
  }

  const expectedDays =
    daysInYear(expectedYear)

  if (
    days.length !==
    expectedDays
  ) {
    fail(
      'get_public_work_analytics response.days',
      `expected ${expectedDays} unique calendar days for ${expectedYear}, received ${days.length}`
    )
  }

  return {
    year: expectedYear,
    average_net_minutes_per_working_day:
      payload.average_net_minutes_per_working_day,
    average_coffees_per_working_day:
      payload.average_coffees_per_working_day,
    days,
  }
}
