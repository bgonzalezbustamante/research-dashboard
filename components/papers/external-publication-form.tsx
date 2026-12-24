import ActionForm from '@/components/ui/action-form'
import Button from '@/components/ui/button'
import {
  externalPublicationLanguages,
  type ExternalPublicationCollectionRow,
  type ExternalPublicationRow,
} from '@/lib/papers/external-publications'
import { dateInputLimits } from '@/lib/validation/date'
import type { FormResult } from '@/lib/validation/form-result'
import { publicationIndexes } from '@/lib/website/paper-content'

export type ProjectOption = {
  id: string
  short_title: string
  title: string
}

const inputClass =
  'w-full rounded-md border border-oxford-stone bg-white px-3 py-2 text-sm text-oxford-charcoal outline-none transition focus:border-oxford-blue focus:ring-1 focus:ring-oxford-blue'

const labelClass =
  'mb-1 block text-sm font-medium text-oxford-charcoal'

export default function ExternalPublicationForm({
  action,
  projects,
  publication,
  linkedProjectIds = [],
  submitLabel,
  showVisibility = true,
  showProjects = true,
  showCollections = true,
  showDetails = true,
  collections = [],
  linkedCollectionIds = [],
  websiteEditable = false,
}: {
  action: (
    formData: FormData
  ) => Promise<FormResult>
  projects: ProjectOption[]
  publication?: ExternalPublicationRow
  linkedProjectIds?: string[]
  submitLabel: string
  showVisibility?: boolean
  showProjects?: boolean
  showCollections?: boolean
  showDetails?: boolean
  collections?: ExternalPublicationCollectionRow[]
  linkedCollectionIds?: string[]
  websiteEditable?: boolean
}) {
  const prefix =
    publication?.id ?? 'new'


  return (
    <ActionForm
      action={action}
      data-website-editable={
        websiteEditable
          ? 'true'
          : undefined
      }
      className="mt-5"
    >
      {publication && (
        <input
          type="hidden"
          name="id"
          value={publication.id}
        />
      )}

      {publication?.updated_at && (
        <input
          type="hidden"
          name="expected_updated_at"
          value={
            publication.updated_at
          }
        />
      )}

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
        <div className="md:col-span-2 xl:col-span-4">
          <label
            htmlFor={`${prefix}-title`}
            className={labelClass}
          >
            Title
          </label>

          <input
            id={`${prefix}-title`}
            name="title"
            type="text"
            required
            maxLength={500}
            defaultValue={
              publication?.title ?? ''
            }
            className={inputClass}
          />
        </div>

        <div className="md:col-span-2">
          <label
            htmlFor={`${prefix}-authors`}
            className={labelClass}
          >
            Authors
          </label>

          <textarea
            id={`${prefix}-authors`}
            name="authors"
            rows={4}
            required
            defaultValue={
              publication?.authors.join(
                '\n'
              ) ?? ''
            }
            placeholder={'One author per line, in citation order'}
            className={inputClass}
          />
        </div>

        <div className="md:col-span-2">
          <label
            htmlFor={`${prefix}-venue`}
            className={labelClass}
          >
            Venue
          </label>

          <input
            id={`${prefix}-venue`}
            name="venue"
            type="text"
            maxLength={300}
            defaultValue={
              publication?.venue ?? ''
            }
            placeholder="Journal, book or report series"
            className={inputClass}
          />

          <div className="mt-4 grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor={`${prefix}-year`}
                className={labelClass}
              >
                Year
              </label>

              <input
                id={`${prefix}-year`}
                name="publication_year"
                type="number"
                required
                min={1900}
                max={2100}
                defaultValue={
                  publication?.publication_year ??
                  ''
                }
                className={inputClass}
              />
            </div>

            <div>
              <label
                htmlFor={`${prefix}-date`}
                className={labelClass}
              >
                Date (optional)
              </label>

              <input
                id={`${prefix}-date`}
                name="published_on"
                type="date"
                {...dateInputLimits}
                defaultValue={
                  publication?.published_on ??
                  ''
                }
                className={inputClass}
              />
            </div>
          </div>
        </div>

        <div className="md:col-span-2">
          <label
            htmlFor={`${prefix}-doi`}
            className={labelClass}
          >
            DOI URL
          </label>

          <input
            id={`${prefix}-doi`}
            name="doi_url"
            type="url"
            defaultValue={
              publication?.doi_url ?? ''
            }
            placeholder="https://doi.org/..."
            className={inputClass}
          />
        </div>

        <div className="md:col-span-2">
          <label
            htmlFor={`${prefix}-url`}
            className={labelClass}
          >
            Publication URL
          </label>

          <input
            id={`${prefix}-url`}
            name="publication_url"
            type="url"
            defaultValue={
              publication?.publication_url ??
              ''
            }
            placeholder="https://..."
            className={inputClass}
          />
        </div>

        <div>
          <label
            htmlFor={`${prefix}-language`}
            className={labelClass}
          >
            Language
          </label>

          <select
            id={`${prefix}-language`}
            name="language"
            defaultValue={
              publication?.language ?? ''
            }
            className={inputClass}
          >
            <option value="">
              Not specified
            </option>
            {externalPublicationLanguages.map(
              (language) => (
                <option
                  key={language}
                  value={language}
                >
                  {language}
                </option>
              )
            )}
          </select>
        </div>

        {showVisibility && (
        <div>
          <label
            htmlFor={`${prefix}-visibility`}
            className={labelClass}
          >
            Visibility
          </label>

          <select
            id={`${prefix}-visibility`}
            name="visibility"
            defaultValue={
              publication?.visibility ??
              'private'
            }
            className={inputClass}
          >
            <option value="private">
              Private
            </option>
            <option value="public">
              Public
            </option>
          </select>
        </div>
        )}

        {showVisibility && (
        <div className="md:col-span-2 xl:col-span-3">
          <label
            htmlFor={`${prefix}-slug`}
            className={labelClass}
          >
            Public slug
          </label>

          <input
            id={`${prefix}-slug`}
            name="slug"
            type="text"
            maxLength={200}
            autoCapitalize="none"
            spellCheck={false}
            defaultValue={
              publication?.slug ?? ''
            }
            placeholder="stable-publication-slug"
            className={inputClass}
          />

          <p className="mt-1 text-xs text-oxford-ash">
            Required when Public. A
            stable public ID for
            consuming sites: lowercase
            letters, numbers, hyphens.
          </p>
        </div>
        )}

        {showDetails && (
          <PublicDetailsFields
            prefix={prefix}
            publication={publication}
          />
        )}

        {showCollections && (
          <CollectionCheckboxes
            collections={collections}
            linkedCollectionIds={
              linkedCollectionIds
            }
          />
        )}

        {showProjects && (
          <ProjectCheckboxes
            projects={projects}
            linkedProjectIds={
              linkedProjectIds
            }
          />
        )}
      </div>

      <div className="mt-5">
        <Button type="submit">
          {submitLabel}
        </Button>
      </div>
    </ActionForm>
  )
}

const detailLinks = [
  {
    name: 'preprint_url',
    label: 'Preprint URL',
  },
  {
    name: 'github_url',
    label: 'Code URL',
  },
  {
    name: 'dataset_url',
    label: 'Dataset URL',
  },
] as const

// Grid children for the optional public details, which follow the rules of
// the Owner's Papers. Owner-only: Website Editors never see them.
function PublicDetailsFields({
  prefix,
  publication,
}: {
  prefix: string
  publication?: ExternalPublicationRow
}) {
  return (
    <>
      <div className="border-t border-oxford-stone pt-5 md:col-span-2 xl:col-span-4">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-serif text-lg font-semibold text-oxford-blue">
            Public details
          </h3>

          <span className="rounded-full border border-oxford-stone bg-oxford-off-white px-2 py-0.5 text-xs font-medium text-oxford-ash">
            Optional
          </span>
        </div>

        <p className="mt-2 text-xs leading-5 text-oxford-ash">
          Shown by consuming sites
          once the publication is
          Public, like the details of
          your own Papers.
        </p>
      </div>

      <div className="md:col-span-2 xl:col-span-4">
        <label
          htmlFor={`${prefix}-citation`}
          className={labelClass}
        >
          Citation
        </label>

        <textarea
          id={`${prefix}-citation`}
          name="citation"
          rows={3}
          maxLength={2000}
          defaultValue={
            publication?.citation ?? ''
          }
          placeholder="Enter the preferred citation exactly as it should appear on the public site."
          className={inputClass}
        />

        <p className="mt-1 text-xs text-oxford-ash">
          Use **title** for bold and
          *venue* for italics. Up to
          2,000 characters.
        </p>
      </div>

      <div className="md:col-span-2 xl:col-span-4">
        <label
          htmlFor={`${prefix}-abstract`}
          className={labelClass}
        >
          Abstract
        </label>

        <textarea
          id={`${prefix}-abstract`}
          name="abstract"
          rows={6}
          defaultValue={
            publication?.abstract ?? ''
          }
          className={inputClass}
        />
      </div>

      <div>
        <label
          htmlFor={`${prefix}-publication-index`}
          className={labelClass}
        >
          Publication index
        </label>

        <select
          id={`${prefix}-publication-index`}
          name="publication_index"
          defaultValue={
            publication?.publication_index ??
            ''
          }
          className={inputClass}
        >
          <option value="">
            Not specified
          </option>
          {publicationIndexes.map(
            (publicationIndex) => (
              <option
                key={publicationIndex}
                value={publicationIndex}
              >
                {publicationIndex}
              </option>
            )
          )}
        </select>
      </div>

      {detailLinks.map(
        (link) => (
          <div key={link.name}>
            <label
              htmlFor={`${prefix}-${link.name}`}
              className={labelClass}
            >
              {link.label}
            </label>

            <input
              id={`${prefix}-${link.name}`}
              name={link.name}
              type="url"
              maxLength={2048}
              defaultValue={
                publication?.[
                  link.name
                ] ?? ''
              }
              placeholder="https://..."
              className={inputClass}
            />
          </div>
        )
      )}
    </>
  )
}

export function CollectionCheckboxes({
  collections,
  linkedCollectionIds = [],
  emptyMessage = 'No collections yet. Create one below to group publications for a site.',
}: {
  collections: ExternalPublicationCollectionRow[]
  linkedCollectionIds?: string[]
  emptyMessage?: string
}) {
  const linked =
    new Set(linkedCollectionIds)

  return (
    <div className="md:col-span-2 xl:col-span-4">
      <span className={labelClass}>
        Collections
      </span>

      {collections.length === 0 ? (
        <p className="text-sm text-oxford-ash">
          {emptyMessage}
        </p>
      ) : (
        <div className="grid max-h-56 gap-2 overflow-y-auto rounded-md border border-oxford-stone bg-oxford-off-white p-3 md:grid-cols-2">
          {collections.map(
            (collection) => (
              <label
                key={collection.id}
                className="flex cursor-pointer items-start gap-3 rounded-md bg-white px-3 py-2 text-sm transition hover:bg-oxford-shell"
              >
                <input
                  type="checkbox"
                  name="collection_id"
                  value={collection.id}
                  defaultChecked={linked.has(
                    collection.id
                  )}
                  className="mt-1 h-4 w-4 accent-oxford-blue"
                />

                <span className="min-w-0">
                  <span className="font-medium text-oxford-charcoal">
                    {collection.name}
                  </span>
                  <span className="mt-0.5 block text-xs leading-5 text-oxford-ash">
                    <code>
                      {collection.slug}
                    </code>
                  </span>
                </span>
              </label>
            )
          )}
        </div>
      )}
    </div>
  )
}

export function ProjectCheckboxes({
  projects,
  linkedProjectIds = [],
}: {
  projects: ProjectOption[]
  linkedProjectIds?: string[]
}) {
  const linked =
    new Set(linkedProjectIds)

  return (
    <div className="md:col-span-2 xl:col-span-4">
      <span className={labelClass}>
        Related projects (optional)
      </span>

      {projects.length === 0 ? (
        <p className="text-sm text-oxford-ash">
          No projects yet.
        </p>
      ) : (
        <div className="grid max-h-56 gap-2 overflow-y-auto rounded-md border border-oxford-stone bg-oxford-off-white p-3 md:grid-cols-2">
          {projects.map(
            (project) => (
              <label
                key={project.id}
                className="flex cursor-pointer items-start gap-3 rounded-md bg-white px-3 py-2 text-sm transition hover:bg-oxford-shell"
              >
                <input
                  type="checkbox"
                  name="project_id"
                  value={project.id}
                  defaultChecked={linked.has(
                    project.id
                  )}
                  className="mt-1 h-4 w-4 accent-oxford-blue"
                />

                <span className="min-w-0">
                  <span className="font-medium text-oxford-charcoal">
                    {project.short_title}
                  </span>
                  <span className="mt-0.5 block text-xs leading-5 text-oxford-ash">
                    {project.title}
                  </span>
                </span>
              </label>
            )
          )}
        </div>
      )}
    </div>
  )
}
