import {
  CONTROLLED_VOCABULARIES,
  RPC_FIELDS,
} from './contract.generated.js'

export type PublicationIndex =
  (typeof CONTROLLED_VOCABULARIES)['publication-index'][number]
export type PaperLanguage =
  (typeof CONTROLLED_VOCABULARIES)['paper-language'][number]
export type ProjectRole =
  (typeof CONTROLLED_VOCABULARIES)['project-role'][number]
export type ProjectStatus =
  (typeof CONTROLLED_VOCABULARIES)['project-status'][number]
export type ConferencePresentationType =
  (typeof CONTROLLED_VOCABULARIES)['conference-presentation-type'][number]
export type TeachingRole =
  (typeof CONTROLLED_VOCABULARIES)['teaching-role'][number]
export type TeachingLevel =
  (typeof CONTROLLED_VOCABULARIES)['teaching-level'][number]
export type PublicAvailabilityType =
  (typeof CONTROLLED_VOCABULARIES)['availability-type'][number]
export type SoftwareCategory =
  (typeof CONTROLLED_VOCABULARIES)['software-category'][number]
export type SoftwareDevelopmentStage =
  (typeof CONTROLLED_VOCABULARIES)['software-development-stage'][number]
export type SoftwareStatus =
  (typeof CONTROLLED_VOCABULARIES)['software-status'][number]
export type RepositoryVisibility =
  (typeof CONTROLLED_VOCABULARIES)['repository-visibility'][number]
export type SignedDocumentStatus =
  (typeof CONTROLLED_VOCABULARIES)['document-status'][number]
export type LegacyFingerprintAlgorithm =
  (typeof CONTROLLED_VOCABULARIES)['legacy-fingerprint-algorithm'][number]
export type PublicationAuthorship =
  (typeof CONTROLLED_VOCABULARIES)['publication-authorship'][number]

export type PublicPaper = {
  slug: string
  title: string
  authors: string[]
  abstract: string | null
  venue: string | null
  publication_date: string | null
  doi_url: string | null
  publication_url: string | null
  preprint_url: string | null
  github_url: string | null
  dataset_url: string | null
  featured: boolean
  publication_index: PublicationIndex | null
  language: PaperLanguage | null
  google_scholar_citations: number | null
  google_scholar_citations_captured_on: string | null
  project_url: string | null
  si_file_url: string | null
}

export type PublicPaperDetail =
  PublicPaper & {
    citation: string | null
    highlight_text: string | null
    highlight_image_filename: string | null
    highlight_image_alt: string | null
    highlight_image_caption: string | null
  }

export type PublicConferencePresentation = {
  event_name: string
  event_short_name: string
  location: string | null
  presentation_date: string
  start_date: string
  end_date: string
  personal_attendance: boolean
  involves_trip: boolean
  presentation_title: string | null
  authors: string[]
  presentation_type: ConferencePresentationType
  url: string | null
}

export type PublicProject = {
  slug: string
  short_title: string
  title: string
  abstract: string
  role: ProjectRole | null
  funder: string
  funder_note: string | null
  url: string | null
  start_year: number | null
  end_year: number | null
  status: ProjectStatus
  featured: boolean
  project_image_filename: string | null
  funder_image_filename: string | null
  publication_slugs: string[]
  conference_presentations: PublicConferencePresentation[]
}

export type PublicTeachingItem = {
  slug: string | null
  name: string
  institution: string
  summary: string
  role: TeachingRole | null
  start_year: number
  end_year: number | null
  is_current: boolean
  levels: TeachingLevel[]
  times_taught: number
  student_count: number
  course_image_filename: string | null
}

export type PublicTeachingSettings = {
  teaching_season_active: boolean
}

export type PublicCalendarSettings = {
  catholic_calendar_active: boolean
  stress_test_active: boolean
}

export type PublicSoftwareItem = {
  slug: string
  name: string
  short_description: string
  category: SoftwareCategory
  current_version: string | null
  development_stage: SoftwareDevelopmentStage
  status: SoftwareStatus
  repository_visibility: RepositoryVisibility
  repository_url: string | null
  production_url: string | null
  documentation_url: string | null
  start_year: number | null
  end_year: number | null
  featured: boolean
}

export type PublicSignedDocument = {
  code: string
  title: string
  issued_at: string
  sha256: string
  status: SignedDocumentStatus
  registered_at: string
  revoked_at: string | null
  revocation_note: string | null
}

export type PublicLegacyDocument = {
  slug: string
  title: string
  issued_at: string
  fingerprint: string
  fingerprint_algorithm: LegacyFingerprintAlgorithm
  original_url: string
}

export type PublicProjectPublication = {
  project_slug: string
  authorship: PublicationAuthorship
  publication_slug: string
  title: string
  authors: string[]
  venue: string | null
  publication_date: string | null
  publication_year: number | null
  doi_url: string | null
  publication_url: string | null
  language: PaperLanguage | null
}

export type PublicExternalPublication = {
  slug: string
  title: string
  authors: string[]
  venue: string | null
  publication_date: string | null
  publication_year: number
  doi_url: string | null
  publication_url: string | null
  language: PaperLanguage | null
  project_slugs: string[]
  collection_slugs: string[]
}

export type PublicExternalPublicationDetails = {
  slug: string
  citation: string | null
  abstract: string | null
  publication_index: PublicationIndex | null
  preprint_url: string | null
  github_url: string | null
  dataset_url: string | null
}

export type PublicCollectionPublication = {
  collection_slug: string
  authorship: PublicationAuthorship
  publication_slug: string
  title: string
  authors: string[]
  venue: string | null
  publication_date: string | null
  publication_year: number | null
  doi_url: string | null
  publication_url: string | null
  language: PaperLanguage | null
}

export type PublicPaperMilestone = {
  target_date: string | null
  completed_on: string | null
  status: 'planned' | 'completed' | 'cancelled'
  committed_days: number | null
  paper_slug: string | null
  flowsavvy_added: boolean
  flowsavvy_added_at: string | null
  title: string
  paper_title: string
}

export type PublicPlanningAllocation = {
  period_start: string
  period_end: string
  allocation_type: 'paper' | 'blocked'
  blocked_type: 'teaching' | 'conference' | 'holiday' | 'administrative' | null
  committed_days: number
  paper_slug: string | null
  superseded_by_milestone: boolean
}

export type PublicAvailabilityItem = {
  type: PublicAvailabilityType
  start_date: string
  end_date: string
  label: string
}

export type PublicWorkDay = {
  date: string
  net_minutes: number
  coffee_count: number
}

export type PublicWorkAnalytics = {
  year: number
  average_net_minutes_per_working_day: number
  average_coffees_per_working_day: number
  days: PublicWorkDay[]
}

type KeysEqual<
  TValue,
  TFields extends readonly string[],
> =
  Exclude<keyof TValue, TFields[number]> extends never
    ? Exclude<TFields[number], keyof TValue> extends never
      ? true
      : false
    : false

type Assert<T extends true> = T

export type PublicPaperContractKeysMatch = Assert<
  KeysEqual<
    PublicPaper,
    typeof RPC_FIELDS.list_public_papers
  >
>

export type PublicPaperDetailContractKeysMatch = Assert<
  KeysEqual<
    PublicPaperDetail,
    typeof RPC_FIELDS.get_public_paper
  >
>

export type PublicProjectContractKeysMatch = Assert<
  KeysEqual<
    PublicProject,
    typeof RPC_FIELDS.list_public_projects
  >
>

export type PublicConferenceContractKeysMatch = Assert<
  KeysEqual<
    PublicConferencePresentation,
    typeof RPC_FIELDS.list_public_conference_presentations
  >
>

export type PublicTeachingContractKeysMatch = Assert<
  KeysEqual<
    PublicTeachingItem,
    typeof RPC_FIELDS.list_public_teaching
  >
>

export type PublicTeachingSettingsContractKeysMatch = Assert<
  KeysEqual<
    PublicTeachingSettings,
    typeof RPC_FIELDS.get_public_teaching_settings
  >
>

export type PublicCalendarSettingsContractKeysMatch = Assert<
  KeysEqual<
    PublicCalendarSettings,
    typeof RPC_FIELDS.get_public_calendar_settings
  >
>

export type PublicSoftwareListContractKeysMatch = Assert<
  KeysEqual<
    PublicSoftwareItem,
    typeof RPC_FIELDS.list_public_software
  >
>

export type PublicSoftwareDetailContractKeysMatch = Assert<
  KeysEqual<
    PublicSoftwareItem,
    typeof RPC_FIELDS.get_public_software
  >
>

export type PublicSignedDocumentContractKeysMatch = Assert<
  KeysEqual<
    PublicSignedDocument,
    typeof RPC_FIELDS.get_public_signed_document
  >
>

// The hash lookup reuses the signed-document parser, so its fields must stay identical.
export type PublicSignedDocumentBySha256ContractKeysMatch = Assert<
  KeysEqual<
    PublicSignedDocument,
    typeof RPC_FIELDS.get_public_signed_document_by_sha256
  >
>

export type PublicLegacyDocumentContractKeysMatch = Assert<
  KeysEqual<
    PublicLegacyDocument,
    typeof RPC_FIELDS.get_public_legacy_document
  >
>

export type PublicProjectPublicationContractKeysMatch = Assert<
  KeysEqual<
    PublicProjectPublication,
    typeof RPC_FIELDS.list_public_project_publications
  >
>

export type PublicExternalPublicationContractKeysMatch = Assert<
  KeysEqual<
    PublicExternalPublication,
    typeof RPC_FIELDS.list_public_external_publications
  >
>

export type PublicExternalPublicationDetailsContractKeysMatch = Assert<
  KeysEqual<
    PublicExternalPublicationDetails,
    typeof RPC_FIELDS.list_public_external_publication_details
  >
>

export type PublicCollectionPublicationContractKeysMatch = Assert<
  KeysEqual<
    PublicCollectionPublication,
    typeof RPC_FIELDS.list_public_collection_publications
  >
>

export type PublicPaperMilestoneContractKeysMatch = Assert<
  KeysEqual<
    PublicPaperMilestone,
    typeof RPC_FIELDS.list_public_paper_milestones
  >
>

export type PublicPlanningAllocationContractKeysMatch = Assert<
  KeysEqual<
    PublicPlanningAllocation,
    typeof RPC_FIELDS.list_public_planning_allocations
  >
>

export type PublicAvailabilityContractKeysMatch = Assert<
  KeysEqual<
    PublicAvailabilityItem,
    typeof RPC_FIELDS.list_public_availability
  >
>

export type PublicWorkAnalyticsContractKeysMatch = Assert<
  KeysEqual<
    PublicWorkAnalytics,
    typeof RPC_FIELDS.get_public_work_analytics
  >
>
