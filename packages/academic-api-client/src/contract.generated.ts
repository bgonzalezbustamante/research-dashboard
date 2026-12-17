// Generated from lib/academic-api-contract.json.
// Do not edit by hand. Run npm run generate:academic-api-client.

export const PUBLIC_RPC_VERSION = "Public RPC v1" as const

export const RPC_FIELDS = {
  "list_public_papers": [
    "slug",
    "title",
    "authors",
    "abstract",
    "venue",
    "publication_date",
    "doi_url",
    "publication_url",
    "preprint_url",
    "github_url",
    "dataset_url",
    "featured",
    "publication_index",
    "language",
    "google_scholar_citations",
    "google_scholar_citations_captured_on",
    "project_url",
    "si_file_url"
  ],
  "get_public_paper": [
    "slug",
    "title",
    "authors",
    "abstract",
    "venue",
    "publication_date",
    "doi_url",
    "publication_url",
    "preprint_url",
    "github_url",
    "dataset_url",
    "featured",
    "publication_index",
    "language",
    "google_scholar_citations",
    "google_scholar_citations_captured_on",
    "citation",
    "highlight_text",
    "highlight_image_filename",
    "highlight_image_alt",
    "highlight_image_caption",
    "project_url",
    "si_file_url"
  ],
  "list_public_projects": [
    "slug",
    "short_title",
    "title",
    "abstract",
    "role",
    "funder",
    "funder_note",
    "url",
    "start_year",
    "end_year",
    "status",
    "featured",
    "project_image_filename",
    "funder_image_filename",
    "publication_slugs",
    "conference_presentations"
  ],
  "get_public_project": [
    "slug",
    "short_title",
    "title",
    "abstract",
    "role",
    "funder",
    "funder_note",
    "url",
    "start_year",
    "end_year",
    "status",
    "featured",
    "project_image_filename",
    "funder_image_filename",
    "publication_slugs",
    "conference_presentations"
  ],
  "list_public_project_publications": [
    "project_slug",
    "authorship",
    "publication_slug",
    "title",
    "authors",
    "venue",
    "publication_date",
    "publication_year",
    "doi_url",
    "publication_url",
    "language"
  ],
  "list_public_external_publications": [
    "slug",
    "title",
    "authors",
    "venue",
    "publication_date",
    "publication_year",
    "doi_url",
    "publication_url",
    "language",
    "project_slugs",
    "collection_slugs"
  ],
  "list_public_external_publication_details": [
    "slug",
    "citation",
    "abstract",
    "publication_index",
    "preprint_url",
    "github_url",
    "dataset_url"
  ],
  "list_public_collection_publications": [
    "collection_slug",
    "authorship",
    "publication_slug",
    "title",
    "authors",
    "venue",
    "publication_date",
    "publication_year",
    "doi_url",
    "publication_url",
    "language"
  ],
  "list_public_conference_presentations": [
    "event_name",
    "event_short_name",
    "location",
    "presentation_date",
    "start_date",
    "end_date",
    "personal_attendance",
    "involves_trip",
    "presentation_title",
    "authors",
    "presentation_type",
    "url"
  ],
  "list_public_teaching": [
    "slug",
    "name",
    "institution",
    "summary",
    "role",
    "start_year",
    "end_year",
    "is_current",
    "levels",
    "times_taught",
    "student_count",
    "course_image_filename"
  ],
  "get_public_teaching_settings": [
    "teaching_season_active"
  ],
  "get_public_calendar_settings": [
    "catholic_calendar_active",
    "stress_test_active"
  ],
  "list_public_software": [
    "slug",
    "name",
    "short_description",
    "category",
    "current_version",
    "development_stage",
    "status",
    "repository_visibility",
    "repository_url",
    "production_url",
    "documentation_url",
    "start_year",
    "end_year",
    "featured"
  ],
  "get_public_software": [
    "slug",
    "name",
    "short_description",
    "category",
    "current_version",
    "development_stage",
    "status",
    "repository_visibility",
    "repository_url",
    "production_url",
    "documentation_url",
    "start_year",
    "end_year",
    "featured"
  ],
  "get_public_work_analytics": [
    "year",
    "average_net_minutes_per_working_day",
    "average_coffees_per_working_day",
    "days"
  ],
  "list_public_availability": [
    "type",
    "start_date",
    "end_date",
    "label"
  ],
  "list_public_paper_milestones": [
    "target_date",
    "completed_on",
    "status",
    "committed_days",
    "paper_slug",
    "flowsavvy_added",
    "flowsavvy_added_at",
    "title",
    "paper_title"
  ],
  "list_public_planning_allocations": [
    "period_start",
    "period_end",
    "allocation_type",
    "blocked_type",
    "committed_days",
    "paper_slug",
    "superseded_by_milestone"
  ],
  "get_public_signed_document": [
    "code",
    "title",
    "issued_at",
    "sha256",
    "status",
    "registered_at",
    "revoked_at",
    "revocation_note"
  ],
  "get_public_signed_document_by_sha256": [
    "code",
    "title",
    "issued_at",
    "sha256",
    "status",
    "registered_at",
    "revoked_at",
    "revocation_note"
  ],
  "get_public_legacy_document": [
    "slug",
    "title",
    "issued_at",
    "fingerprint",
    "fingerprint_algorithm",
    "original_url"
  ]
} as const

export const RPC_PARAMETERS = {
  "list_public_papers": [],
  "get_public_paper": [
    "p_slug"
  ],
  "list_public_projects": [],
  "get_public_project": [
    "p_slug"
  ],
  "list_public_project_publications": [],
  "list_public_external_publications": [],
  "list_public_external_publication_details": [],
  "list_public_collection_publications": [],
  "list_public_conference_presentations": [],
  "list_public_teaching": [],
  "get_public_teaching_settings": [],
  "get_public_calendar_settings": [],
  "list_public_software": [],
  "get_public_software": [
    "p_slug"
  ],
  "get_public_work_analytics": [
    "p_year"
  ],
  "list_public_availability": [
    "p_year"
  ],
  "list_public_paper_milestones": [],
  "list_public_planning_allocations": [],
  "get_public_signed_document": [
    "p_code"
  ],
  "get_public_signed_document_by_sha256": [
    "p_sha256"
  ],
  "get_public_legacy_document": [
    "p_slug"
  ]
} as const

export const CONTROLLED_VOCABULARIES = {
  "publication-index": [
    "WoS-SSCI",
    "Scopus",
    "WoS-ESCI",
    "Book chapter",
    "SciELO/Latindex",
    "Working paper",
    "Preprint",
    "Dataset"
  ],
  "paper-language": [
    "English",
    "Spanish",
    "Portuguese",
    "Dutch",
    "German",
    "French",
    "Italian"
  ],
  "project-role": [
    "Principal Investigator",
    "Research Associate",
    "Consultancy Chief",
    "Consultant"
  ],
  "project-status": [
    "active",
    "completed"
  ],
  "conference-presentation-type": [
    "Conference paper",
    "Keynote",
    "Workshop",
    "Guest lecture"
  ],
  "teaching-role": [
    "Course Convenor",
    "Lecturer",
    "Tutor",
    "Thesis Supervisor",
    "Examiner"
  ],
  "teaching-level": [
    "undergraduate",
    "master",
    "phd"
  ],
  "availability-type": [
    "winter_holiday",
    "summer_holiday",
    "trip",
    "unavailable"
  ],
  "software-category": [
    "Application",
    "Website",
    "Utility",
    "Reusable component",
    "Package/library",
    "API/service",
    "Data product",
    "Template",
    "Other"
  ],
  "software-development-stage": [
    "Alpha",
    "Beta",
    "Release candidate",
    "Stable",
    "Maintenance"
  ],
  "software-status": [
    "active",
    "paused",
    "completed",
    "archived"
  ],
  "repository-visibility": [
    "public",
    "private"
  ],
  "publication-authorship": [
    "own",
    "external"
  ],
  "document-status": [
    "registered",
    "revoked"
  ],
  "legacy-fingerprint-algorithm": [
    "unconfirmed-32-hex"
  ]
} as const

export const WORK_ANALYTICS_DAY_FIELDS = [
  "date",
  "net_minutes",
  "coffee_count"
] as const

export type AcademicApiRpcName = keyof typeof RPC_FIELDS
