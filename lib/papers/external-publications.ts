import { readOptionalDate } from '@/lib/validation/date'
import { isValidHttpUrl } from '@/lib/validation/url'
import { readPaperWebsiteCitation } from '@/lib/website/paper-content'

// Values mirror the external_publications_language_check constraint, which
// reuses the Paper language vocabulary.
export const externalPublicationLanguages = [
  'English',
  'Spanish',
  'Portuguese',
  'Dutch',
  'German',
  'French',
  'Italian',
] as const

// Public details beyond the bibliographic record, with the same rules as the
// Owner's Papers. Only the Owner edits them; Website Editors never send them.
export type ExternalPublicationDetails = {
  citation: string | null
  abstract: string | null
  publication_index: string | null
  preprint_url: string | null
  github_url: string | null
  dataset_url: string | null
}

export type ExternalPublicationRow = {
  id: string
  title: string
  authors: string[]
  venue: string | null
  publication_year: number
  published_on: string | null
  doi_url: string | null
  publication_url: string | null
  language: string | null
  visibility: 'private' | 'public'
  slug?: string | null
  created_by?: string | null
  editor_edited_at?: string | null
  updated_at?: string | null
} & Partial<ExternalPublicationDetails>

// Mirrors the cap in create_my_external_publication: a Website Editor may
// have at most this many publications awaiting review.
export const editorPendingPublicationLimit = 20

export type ExternalPublicationCollectionRow = {
  id: string
  slug: string
  name: string
  description: string | null
}

export const publicSlugPattern =
  /^[a-z0-9]+(?:-[a-z0-9]+)*$/

// Suggests a public slug such as "partner-study-on-voting-2025" from a title
// and year: accents removed, lowercase, single hyphens, about 80 characters.
export function suggestExternalPublicationSlug(
  title: string,
  year: number
) {
  const words =
    title
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim()
      .split(' ')
      .filter(Boolean)

  const kept: string[] = []

  for (const word of words) {
    if (
      [...kept, word].join('-').length > 80
    ) {
      break
    }

    kept.push(word)
  }

  return [
    ...kept,
    String(year),
  ].join('-')
}

const allowedLanguages =
  new Set<string>(
    externalPublicationLanguages
  )

const allowedVisibilities = new Set([
  'private',
  'public',
])

function getRequiredText(
  formData: FormData,
  name: string
) {
  const value = formData.get(name)

  return typeof value === 'string'
    ? value.trim()
    : ''
}

function getOptionalText(
  formData: FormData,
  name: string
) {
  const value =
    getRequiredText(formData, name)

  return value.length > 0
    ? value
    : null
}

function getUuidList(
  formData: FormData,
  name: string
) {
  return formData
    .getAll(name)
    .filter(
      (value):
        value is string =>
        typeof value ===
        'string'
    )
    .map((value) =>
      value.trim()
    )
    .filter(Boolean)
}

export type ExternalPublicationFields = {
  p_title: string
  p_authors: string[]
  p_publication_year: number
  p_published_on: string | null
  p_venue: string | null
  p_doi_url: string | null
  p_publication_url: string | null
  p_language: string | null
  p_visibility: string
  p_slug: string | null
  p_project_ids: string[]
  p_collection_ids: string[]
  p_citation: string | null
  p_abstract: string | null
  p_publication_index: string | null
  p_preprint_url: string | null
  p_github_url: string | null
  p_dataset_url: string | null
}

export function readExternalPublicationFields(
  formData: FormData
):
  | {
      fields: ExternalPublicationFields
      error?: never
    }
  | {
      fields?: never
      error: string
    } {
  const title =
    getRequiredText(
      formData,
      'title'
    )

  if (
    title.length === 0 ||
    title.length > 500
  ) {
    return {
      error:
        'Title is required and must be 500 characters or fewer.',
    }
  }

  const authors =
    getRequiredText(
      formData,
      'authors'
    )
      .split(/\r?\n/)
      .map((author) =>
        author.trim()
      )
      .filter(Boolean)

  if (
    authors.length === 0 ||
    authors.length > 100
  ) {
    return {
      error:
        'Enter between 1 and 100 authors, one per line.',
    }
  }

  if (
    authors.some(
      (author) =>
        author.length > 300
    )
  ) {
    return {
      error:
        'Each author name must be 300 characters or fewer.',
    }
  }

  const publicationYear =
    Number.parseInt(
      getRequiredText(
        formData,
        'publication_year'
      ),
      10
    )

  if (
    !Number.isInteger(
      publicationYear
    ) ||
    publicationYear < 1900 ||
    publicationYear > 2100
  ) {
    return {
      error:
        'Publication year must be between 1900 and 2100.',
    }
  }

  const publishedOnResult =
    readOptionalDate(
      formData,
      'published_on',
      'Publication date'
    )

  if (
    publishedOnResult.date ===
    undefined
  ) {
    return {
      error:
        publishedOnResult.error,
    }
  }

  const publishedOn =
    publishedOnResult.date

  if (
    publishedOn &&
    Number(
      publishedOn.slice(0, 4)
    ) !== publicationYear
  ) {
    return {
      error:
        'The publication date must fall in the publication year.',
    }
  }

  const venue =
    getOptionalText(
      formData,
      'venue'
    )

  if (
    venue &&
    venue.length > 300
  ) {
    return {
      error:
        'Venue must be 300 characters or fewer.',
    }
  }

  const doiUrl =
    getOptionalText(
      formData,
      'doi_url'
    )

  const publicationUrl =
    getOptionalText(
      formData,
      'publication_url'
    )

  for (const url of [
    doiUrl,
    publicationUrl,
  ]) {
    if (
      url &&
      (!isValidHttpUrl(url) ||
        url.length > 2048)
    ) {
      return {
        error:
          'DOI and publication links must be absolute HTTP(S) URLs.',
      }
    }
  }

  const preprintUrl =
    getOptionalText(
      formData,
      'preprint_url'
    )

  const githubUrl =
    getOptionalText(
      formData,
      'github_url'
    )

  const datasetUrl =
    getOptionalText(
      formData,
      'dataset_url'
    )

  for (const url of [
    preprintUrl,
    githubUrl,
    datasetUrl,
  ]) {
    if (
      url &&
      (!isValidHttpUrl(url) ||
        url.length > 2048)
    ) {
      return {
        error:
          'Preprint, code and dataset links must be absolute HTTP(S) URLs.',
      }
    }
  }

  const citation =
    readPaperWebsiteCitation(
      formData
    )

  if (!citation.content) {
    return {
      error:
        citation.error ??
        'The citation is invalid.',
    }
  }

  const language =
    getOptionalText(
      formData,
      'language'
    )

  if (
    language &&
    !allowedLanguages.has(
      language
    )
  ) {
    return {
      error:
        'Invalid publication language.',
    }
  }

  const visibility =
    getRequiredText(
      formData,
      'visibility'
    ) || 'private'

  if (
    !allowedVisibilities.has(
      visibility
    )
  ) {
    return {
      error:
        'Invalid public visibility.',
    }
  }

  const rawSlug =
    getOptionalText(
      formData,
      'slug'
    )

  const slug =
    rawSlug?.toLowerCase() ??
    null

  if (
    slug &&
    (slug.length > 200 ||
      !publicSlugPattern.test(slug))
  ) {
    return {
      error:
        'Slug must use lowercase letters, numbers, and single hyphens only.',
    }
  }

  if (
    visibility === 'public' &&
    !slug
  ) {
    return {
      error:
        'Public external publications require a slug.',
    }
  }

  return {
    fields: {
      p_title: title,
      p_authors: authors,
      p_publication_year:
        publicationYear,
      p_published_on:
        publishedOn,
      p_venue: venue,
      p_doi_url: doiUrl,
      p_publication_url:
        publicationUrl,
      p_language: language,
      p_visibility: visibility,
      p_slug: slug,
      p_project_ids:
        getUuidList(
          formData,
          'project_id'
        ),
      p_collection_ids:
        getUuidList(
          formData,
          'collection_id'
        ),
      p_citation:
        citation.content.citation,
      p_abstract:
        getOptionalText(
          formData,
          'abstract'
        ),
      p_publication_index:
        citation.content
          .publication_index,
      p_preprint_url:
        preprintUrl,
      p_github_url: githubUrl,
      p_dataset_url: datasetUrl,
    },
  }
}
