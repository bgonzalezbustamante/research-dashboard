import Link from 'next/link'

import PageHeader from '@/components/page-header'
import ListPagination from '@/components/ui/list-pagination'
import ActionForm from '@/components/ui/action-form'
import Button from '@/components/ui/button'
import ButtonLink from '@/components/ui/button-link'
import Card from '@/components/ui/card'
import ConfirmAction from '@/components/ui/confirm-action'
import {
  requireDashboardAccess,
} from '@/lib/auth/dashboard-access'
import { createClient } from '@/lib/supabase/server'
import { dateInputLimits } from '@/lib/validation/date'

import {
  createConferencePresentation,
  deleteConferencePresentation,
  updateConferencePresentation,
} from './actions'

type ConferencesPageProps = {
  searchParams: Promise<{
    error?: string
    created?: string
    saved?: string
    deleted?: string
    page?: string
    q?: string
    year?: string
    type?: string
    attendance?: string
    trip?: string
  }>
}

type ConferencePresentation = {
  id: string
  paper_id: string | null
  event_name: string
  event_short_name: string
  location: string | null
  start_date: string
  end_date: string
  presentation_title: string | null
  authors: string[]
  presentation_type:
    | 'Conference paper'
    | 'Keynote'
    | 'Workshop'
    | 'Guest lecture'
  personal_attendance: boolean
  involves_trip: boolean
  url: string | null
  notes: string | null
}

type PaperRow = {
  id: string
  short_title: string
  title: string
  status: string
}

const inputClass =
  'w-full rounded-md border border-oxford-stone bg-white px-3 py-2 text-sm text-oxford-charcoal outline-none transition focus:border-oxford-blue focus:ring-1 focus:ring-oxford-blue'

const labelClass =
  'mb-1 block text-sm font-medium text-oxford-charcoal'

const CONFERENCES_PER_PAGE = 10

const presentationTypes = [
  'Conference paper',
  'Keynote',
  'Workshop',
  'Guest lecture',
] as const

function eventShortNameClass(name: string) {
  const colours = [
    'border-[#24486d] bg-[#e9eff6] text-[#163955]',
    'border-[#ebb4a4] bg-[#fff0eb] text-[#9a4436]',
    'border-[#9ad5cb] bg-[#e9f8f5] text-[#176660]',
  ]
  let hash = 0
  for (const character of name.toLowerCase()) {
    hash = (hash + character.charCodeAt(0)) % colours.length
  }
  return colours[hash]
}

function formatDate(
  value: string | null
) {
  if (!value) {
    return '—'
  }

  const [
    year,
    month,
    day,
  ] = value
    .slice(0, 10)
    .split('-')
    .map(Number)

  return new Intl.DateTimeFormat(
    'en-GB',
    {
      timeZone: 'UTC',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }
  ).format(
    new Date(
      Date.UTC(
        year,
        month - 1,
        day
      )
    )
  )
}

function formatDateRange(
  startDate: string,
  endDate: string
) {
  if (startDate === endDate) {
    return formatDate(
      startDate
    )
  }

  return `${formatDate(
    startDate
  )} – ${formatDate(
    endDate
  )}`
}

function getToday() {
  const parts =
    new Intl.DateTimeFormat(
      'en-GB',
      {
        timeZone:
          'Europe/Amsterdam',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }
    ).formatToParts(
      new Date()
    )

  const values =
    Object.fromEntries(
      parts.map((part) => [
        part.type,
        part.value,
      ])
    )

  return `${values.year}-${values.month}-${values.day}`
}

function sortPresentations(
  presentations: ConferencePresentation[],
  today: string
) {
  return [
    ...presentations,
  ].sort((a, b) => {
    const aUpcoming =
      a.end_date >= today

    const bUpcoming =
      b.end_date >= today

    if (
      aUpcoming &&
      !bUpcoming
    ) {
      return -1
    }

    if (
      !aUpcoming &&
      bUpcoming
    ) {
      return 1
    }

    if (
      aUpcoming &&
      bUpcoming
    ) {
      return a.start_date.localeCompare(
        b.start_date
      )
    }

    if (
      a.start_date !==
      b.start_date
    ) {
      return b.start_date.localeCompare(
        a.start_date
      )
    }

    return a.event_name.localeCompare(
      b.event_name
    )
  })
}

export default async function ConferencesPage({
  searchParams,
}: ConferencesPageProps) {
  const access =
    await requireDashboardAccess()

  const params =
    await searchParams

  const searchQuery = params.q?.trim() ?? ''
  const normalisedQuery = searchQuery.toLowerCase()
  const attendanceFilter =
    ['yes', 'no'].includes(params.attendance ?? '')
      ? params.attendance!
      : 'all'
  const tripFilter =
    ['yes', 'no'].includes(params.trip ?? '')
      ? params.trip!
      : 'all'
  const typeFilter =
    presentationTypes.includes(params.type as typeof presentationTypes[number])
      ? params.type!
      : 'all'

  const requestedPage =
    Number.parseInt(
      params.page ?? '1',
      10
    )

  const supabase =
    await createClient()

  const [
    presentationsResult,
    papersResult,
  ] = await Promise.all([
    supabase
      .from(
        'conference_presentations'
      )
      .select(`
        id,
        paper_id,
        event_name,
        event_short_name,
        location,
        start_date,
        end_date,
        presentation_title,
        authors,
        presentation_type,
        personal_attendance,
        involves_trip,
        url,
        notes
      `)
      .eq(
        'owner_id',
        access.ownerId
      ),

    supabase
      .from('papers')
      .select(`
        id,
        short_title,
        title,
        status
      `)
      .eq(
        'owner_id',
        access.ownerId
      )
      .order(
        'short_title',
        {
          ascending: true,
        }
      ),
  ])

  if (
    presentationsResult.error
  ) {
    throw new Error(
      `Could not load conference presentations: ${presentationsResult.error.message}`
    )
  }

  if (papersResult.error) {
    throw new Error(
      `Could not load papers: ${papersResult.error.message}`
    )
  }

  const presentations =
    (presentationsResult.data ??
      []) as ConferencePresentation[]

  const papers =
    (papersResult.data ??
      []) as PaperRow[]

  const paperById =
    new Map(
      papers.map(
        (paper) => [
          paper.id,
          paper,
        ]
      )
    )

  const today = getToday()

  const availableYears = [...new Set(
    presentations.map((presentation) => presentation.start_date.slice(0, 4))
  )].sort().reverse()

  const yearFilter =
    params.year && availableYears.includes(params.year)
      ? params.year
      : 'all'

  const matchingPresentations = presentations.filter((presentation) => {
    const searchable = [
      presentation.event_name,
      presentation.event_short_name,
      presentation.presentation_title,
      presentation.location,
      ...(presentation.authors ?? []),
    ].filter(Boolean).join(' ').toLowerCase()

    return (
      (!normalisedQuery || searchable.includes(normalisedQuery)) &&
      (yearFilter === 'all' || presentation.start_date.slice(0, 4) === yearFilter) &&
      (typeFilter === 'all' || presentation.presentation_type === typeFilter) &&
      (attendanceFilter === 'all' ||
        presentation.personal_attendance === (attendanceFilter === 'yes')) &&
      (tripFilter === 'all' ||
        presentation.involves_trip === (tripFilter === 'yes'))
    )
  })

  const sortedPresentations =
    sortPresentations(
      matchingPresentations,
      today
    )

  const upcomingCount =
    presentations.filter(
      (presentation) =>
        presentation.end_date >=
        today
    ).length

  const totalPages =
    Math.max(
      1,
      Math.ceil(
        sortedPresentations.length /
          CONFERENCES_PER_PAGE
      )
    )

  const validRequestedPage =
    Number.isFinite(
      requestedPage
    ) &&
    requestedPage > 0
      ? requestedPage
      : 1

  const currentPage =
    Math.min(
      validRequestedPage,
      totalPages
    )

  const pageStart =
    (currentPage - 1) *
    CONFERENCES_PER_PAGE

  const paginatedPresentations =
    sortedPresentations.slice(
      pageStart,
      pageStart +
        CONFERENCES_PER_PAGE
    )

  const visibleStart =
    sortedPresentations.length === 0
      ? 0
      : pageStart + 1

  const visibleEnd =
    Math.min(
      pageStart +
        CONFERENCES_PER_PAGE,
      sortedPresentations.length
    )

  const getPageHref = (pageNumber: number) => {
    const query = new URLSearchParams()
    if (searchQuery) query.set('q', searchQuery)
    if (yearFilter !== 'all') query.set('year', yearFilter)
    if (typeFilter !== 'all') query.set('type', typeFilter)
    if (attendanceFilter !== 'all') query.set('attendance', attendanceFilter)
    if (tripFilter !== 'all') query.set('trip', tripFilter)
    if (pageNumber > 1) query.set('page', String(pageNumber))
    return query.size > 0 ? `/conferences?${query.toString()}` : '/conferences'
  }

  const isOwner =
    access.canEdit

  return (
    <div id="conferences">
      <PageHeader
        title="Conferences"
        description="Manage conference papers, keynotes, and workshops independently from paper workspaces."
      />

      {params.error && (
        <div className="mb-6 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {params.error}
        </div>
      )}

      {(params.created ||
        params.saved ||
        params.deleted) && (
        <div className="mb-6 rounded-md border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
          {params.created
            ? 'Conference presentation created.'
            : params.saved
              ? 'Conference presentation saved.'
              : 'Conference presentation deleted.'}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <div className="text-xs font-medium uppercase tracking-wide text-oxford-ash">
            Presentations
          </div>
          <div className="mt-2 font-serif text-3xl font-semibold text-oxford-blue">
            {presentations.length}
          </div>
        </Card>

        <Card>
          <div className="text-xs font-medium uppercase tracking-wide text-oxford-ash">
            Upcoming
          </div>
          <div className="mt-2 font-serif text-3xl font-semibold text-oxford-blue">
            {upcomingCount}
          </div>
        </Card>

        <Card>
          <div className="text-xs font-medium uppercase tracking-wide text-oxford-ash">
            Public contract
          </div>
          <p className="mt-2 text-sm leading-6 text-oxford-ash">
            Conference date ranges,
            presentation type,
            personal attendance, trip
            status, and ordered authors
            are public. Notes and the
            optional linked paper remain
            Dashboard-only.
          </p>
        </Card>
      </div>

      {isOwner && (
        <Card className="mt-6">
          <h2 className="font-serif text-xl font-semibold text-oxford-blue">
            Add presentation
          </h2>

          <ActionForm
            action={
              createConferencePresentation
            }
            className="mt-5"
          >
            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label
                  htmlFor="new-conference-event"
                  className={labelClass}
                >
                  Conference or event
                </label>

                <input
                  id="new-conference-event"
                  name="event_name"
                  required
                  placeholder="ECPR General Conference"
                  className={inputClass}
                />
              </div>

              <div>
                <label
                  htmlFor="new-conference-short-name"
                  className={labelClass}
                >
                  Short name
                </label>

                <input
                  id="new-conference-short-name"
                  name="event_short_name"
                  required
                  placeholder="ECPR 2026"
                  className={inputClass}
                />

                <p className="mt-1 text-xs text-oxford-ash">
                  Public short label for
                  the academic website.
                </p>
              </div>

              <div>
                <label
                  htmlFor="new-conference-start-date"
                  className={labelClass}
                >
                  Start date
                </label>

                <input
                  id="new-conference-start-date"
                  name="start_date"
                  type="date"
                  {...dateInputLimits}
                  required
                  className={inputClass}
                />
              </div>

              <div>
                <label
                  htmlFor="new-conference-end-date"
                  className={labelClass}
                >
                  End date
                </label>

                <input
                  id="new-conference-end-date"
                  name="end_date"
                  type="date"
                  {...dateInputLimits}
                  required
                  className={inputClass}
                />
              </div>

              <div>
                <label
                  htmlFor="new-conference-location"
                  className={labelClass}
                >
                  Location
                </label>

                <input
                  id="new-conference-location"
                  name="location"
                  placeholder="Bologna, Italy"
                  className={inputClass}
                />
              </div>

              <div>
                <label
                  htmlFor="new-conference-paper"
                  className={labelClass}
                >
                  Linked paper
                </label>

                <select
                  id="new-conference-paper"
                  name="paper_id"
                  defaultValue=""
                  className={inputClass}
                >
                  <option value="">
                    No linked paper
                  </option>

                  {papers.map(
                    (paper) => (
                      <option
                        key={paper.id}
                        value={paper.id}
                      >
                        {
                          paper.short_title
                        }
                      </option>
                    )
                  )}
                </select>

                <p className="mt-1 text-xs text-oxford-ash">
                  Internal only; this
                  relationship is not
                  exposed to the public
                  website.
                </p>
              </div>

              <div className="md:col-span-2">
                <label
                  htmlFor="new-conference-title"
                  className={labelClass}
                >
                  Presentation title
                </label>

                <input
                  id="new-conference-title"
                  name="presentation_title"
                  placeholder="Optional presentation title"
                  className={inputClass}
                />
              </div>

              <div className="md:col-span-2">
                <label
                  htmlFor="new-conference-authors"
                  className={labelClass}
                >
                  Authors
                </label>

                <textarea
                  id="new-conference-authors"
                  name="authors"
                  rows={3}
                  placeholder="One author per line, in presentation order"
                  className={inputClass}
                />

                <p className="mt-1 text-xs text-oxford-ash">
                  Enter one author per
                  line, in presentation
                  order.
                </p>
              </div>

              <div>
                <label
                  htmlFor="new-conference-type"
                  className={labelClass}
                >
                  Presentation type
                </label>

                <select
                  id="new-conference-type"
                  name="presentation_type"
                  defaultValue="Conference paper"
                  required
                  className={inputClass}
                >
                  <option value="Conference paper">
                    Conference paper
                  </option>
                  <option value="Keynote">
                    Keynote
                  </option>
                  <option value="Workshop">
                    Workshop
                  </option>
                  <option value="Guest lecture">Guest lecture</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="new-conference-url"
                  className={labelClass}
                >
                  URL
                </label>

                <input
                  id="new-conference-url"
                  name="url"
                  type="url"
                  placeholder="https://..."
                  className={inputClass}
                />
              </div>

              <fieldset className="md:col-span-2 rounded-lg border border-oxford-stone bg-oxford-off-white p-4">
                <legend className="sr-only">
                  Planning and attendance
                </legend>

                <div className="text-sm font-medium text-oxford-charcoal">
                  Planning and attendance
                </div>

                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <label className="flex items-start gap-3 text-sm text-oxford-charcoal">
                    <input
                      type="checkbox"
                      name="personal_attendance"
                      className="mt-0.5 h-4 w-4 rounded border-oxford-stone"
                    />

                    <span>
                      <span className="font-medium">
                        Personal attendance
                      </span>
                      <span className="mt-1 block text-xs leading-5 text-oxford-ash">
                        I attended or plan to attend this conference. Its exact conference dates will count in Planning.
                      </span>
                    </span>
                  </label>

                  <label className="flex items-start gap-3 text-sm text-oxford-charcoal">
                    <input
                      type="checkbox"
                      name="involves_trip"
                      className="mt-0.5 h-4 w-4 rounded border-oxford-stone"
                    />

                    <span>
                      <span className="font-medium">
                        Involves trip
                      </span>
                      <span className="mt-1 block text-xs leading-5 text-oxford-ash">
                        Requires personal attendance. Planning adds one travel day before and one after the conference.
                      </span>
                    </span>
                  </label>
                </div>
              </fieldset>

              <div className="md:col-span-2">
                <label
                  htmlFor="new-conference-notes"
                  className={labelClass}
                >
                  Notes
                </label>

                <textarea
                  id="new-conference-notes"
                  name="notes"
                  rows={4}
                  className={inputClass}
                />

                <p className="mt-1 text-xs text-oxford-ash">
                  Dashboard-only;
                  notes are not exposed
                  through the public
                  academic-website
                  contract.
                </p>
              </div>
            </div>

            <div className="mt-5">
              <Button type="submit">
                Add presentation
              </Button>
            </div>
          </ActionForm>
        </Card>
      )}


      <form
        key={[
          searchQuery,
          yearFilter,
          typeFilter,
          attendanceFilter,
          tripFilter,
        ].join('|')}
        method="get"
        className="mt-8 rounded-lg border border-oxford-stone bg-white p-4"
      >
        <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-6">
          <div className="md:col-span-2 lg:col-span-2">
            <label htmlFor="conference-search" className={labelClass}>Search presentations</label>
            <input
              id="conference-search"
              name="q"
              type="search"
              defaultValue={searchQuery}
              placeholder="Event, short name, title, location or author"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="conference-year" className={labelClass}>Year</label>
            <select id="conference-year" name="year" defaultValue={yearFilter} className={inputClass}>
              <option value="all">All years</option>
              {availableYears.map((year) => (
                <option key={year} value={year}>{year}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="conference-type" className={labelClass}>Presentation type</label>
            <select id="conference-type" name="type" defaultValue={typeFilter} className={inputClass}>
              <option value="all">All types</option>
              {presentationTypes.map((type) => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="conference-attendance" className={labelClass}>Personal attendance</label>
            <select id="conference-attendance" name="attendance" defaultValue={attendanceFilter} className={inputClass}>
              <option value="all">All</option>
              <option value="yes">Yes</option>
              <option value="no">No</option>
            </select>
          </div>
          <div>
            <label htmlFor="conference-trip" className={labelClass}>Trip</label>
            <select id="conference-trip" name="trip" defaultValue={tripFilter} className={inputClass}>
              <option value="all">All</option>
              <option value="yes">Yes</option>
              <option value="no">No</option>
            </select>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button type="submit">Apply filters</Button>
          <ButtonLink href="/conferences" variant="secondary">Reset</ButtonLink>
        </div>
      </form>

      <div className="mt-8 flex flex-col gap-3 rounded-lg border border-oxford-stone bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <span className="text-sm text-oxford-ash">
          Showing{' '}
          <strong className="font-medium text-oxford-charcoal">
            {visibleStart ===
            visibleEnd
              ? visibleStart
              : String(
                  visibleStart
                ) +
                '–' +
                String(
                  visibleEnd
                )}
          </strong>{' '}
          of{' '}
          <strong className="font-medium text-oxford-charcoal">
            {sortedPresentations.length}
          </strong>{' '}
          presentations
        </span>

        <span className="text-sm text-oxford-ash">
          Page {currentPage} of{' '}
          {totalPages}
        </span>
      </div>

      <div className="mb-4 mt-4">
        <ListPagination
          label="Conferences"
          position="top"
          currentPage={currentPage}
          totalPages={totalPages}
          getPageHref={getPageHref}
        />
      </div>

      <div className="mt-5 space-y-5">
        {sortedPresentations.length ===
        0 ? (
          <Card>
            <p className="text-sm text-oxford-ash">
              {presentations.length === 0
                ? 'No conference presentations yet.'
                : 'No presentations match these filters.'}
            </p>
          </Card>
        ) : (
          paginatedPresentations.map(
            (presentation) => {
              const upcoming =
                presentation.end_date >=
                today

              const linkedPaper =
                presentation.paper_id
                  ? paperById.get(
                      presentation.paper_id
                    )
                  : null

              return (
                <Card
                  key={
                    presentation.id
                  }
                  className={
                    params.saved ===
                      presentation.id ||
                    params.created ===
                      presentation.id
                      ? 'ring-2 ring-green-200'
                      : ''
                  }
                >
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-serif text-xl font-semibold text-oxford-blue">
                          {
                            presentation.event_name
                          }
                        </h2>

                        <span className={`rounded-full border px-2 py-0.5 text-xs font-medium ${eventShortNameClass(presentation.event_short_name)}`}>
                          {
                            presentation.event_short_name
                          }
                        </span>

                        {upcoming && (
                          <span className="rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-xs font-medium text-sky-900">
                            Upcoming
                          </span>
                        )}

                        {presentation.personal_attendance && (
                          <span className="rounded-full border border-green-200 bg-green-50 px-2 py-0.5 text-xs font-medium text-green-800">
                            Personal attendance
                          </span>
                        )}

                        {presentation.involves_trip && (
                          <span className="rounded-full border border-violet-200 bg-violet-50 px-2 py-0.5 text-xs font-medium text-violet-800">
                            Trip
                          </span>
                        )}
                      </div>

                      <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-oxford-ash">
                        <span>
                          {formatDateRange(
                            presentation.start_date,
                            presentation.end_date
                          )}
                        </span>

                        {presentation.location && (
                          <span>
                            {
                              presentation.location
                            }
                          </span>
                        )}

                        {presentation.presentation_type && (
                          <span>
                            {
                              presentation.presentation_type
                            }
                          </span>
                        )}
                      </div>

                      {presentation.presentation_title && (
                        <p className="mt-3 font-medium text-oxford-charcoal">
                          {
                            presentation.presentation_title
                          }
                        </p>
                      )}

                      {presentation.authors.length > 0 && (
                        <p className="mt-2 text-sm text-oxford-ash">
                          {presentation.authors.join(', ')}
                        </p>
                      )}

                      {linkedPaper && (
                        <p className="mt-2 text-sm text-oxford-ash">
                          Linked paper:{' '}
                          <Link
                            href={`/papers/${linkedPaper.id}`}
                            className="font-medium text-oxford-blue hover:underline"
                          >
                            {
                              linkedPaper.short_title
                            }
                          </Link>
                          <span className="ml-2 text-xs">
                            (Dashboard only)
                          </span>
                        </p>
                      )}

                      {presentation.notes && (
                        <p className="mt-3 whitespace-pre-line text-sm leading-6 text-oxford-charcoal">
                          {
                            presentation.notes
                          }
                        </p>
                      )}

                      {presentation.url && (
                        <a
                          href={
                            presentation.url
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-3 inline-block text-sm font-medium text-oxford-blue hover:underline"
                        >
                          Presentation link
                        </a>
                      )}
                    </div>
                  </div>

                  {isOwner && (
                    <>
                      <details className="mt-5 rounded-lg border border-oxford-stone bg-oxford-off-white p-4">
                        <summary className="cursor-pointer text-sm font-medium text-oxford-blue">
                          Edit presentation
                        </summary>

                        <ActionForm
                          action={
                            updateConferencePresentation
                          }
                          className="mt-4"
                        >
                          <input
                            type="hidden"
                            name="presentation_id"
                            value={
                              presentation.id
                            }
                          />

                          <div className="grid gap-5 md:grid-cols-2">
                            <div>
                              <label
                                htmlFor={`event-${presentation.id}`}
                                className={
                                  labelClass
                                }
                              >
                                Conference
                                or event
                              </label>

                              <input
                                id={`event-${presentation.id}`}
                                name="event_name"
                                required
                                defaultValue={
                                  presentation.event_name
                                }
                                className={
                                  inputClass
                                }
                              />
                            </div>

                            <div>
                              <label
                                htmlFor={`short-name-${presentation.id}`}
                                className={
                                  labelClass
                                }
                              >
                                Short name
                              </label>

                              <input
                                id={`short-name-${presentation.id}`}
                                name="event_short_name"
                                required
                                defaultValue={
                                  presentation.event_short_name
                                }
                                className={
                                  inputClass
                                }
                              />

                              <p className="mt-1 text-xs text-oxford-ash">
                                Public short
                                label for the
                                academic website.
                              </p>
                            </div>

                            <div>
                              <label
                                htmlFor={`start-date-${presentation.id}`}
                                className={
                                  labelClass
                                }
                              >
                                Start date
                              </label>

                              <input
                                id={`start-date-${presentation.id}`}
                                name="start_date"
                                type="date"
                                {...dateInputLimits}
                                required
                                defaultValue={
                                  presentation.start_date
                                }
                                className={
                                  inputClass
                                }
                              />
                            </div>

                            <div>
                              <label
                                htmlFor={`end-date-${presentation.id}`}
                                className={
                                  labelClass
                                }
                              >
                                End date
                              </label>

                              <input
                                id={`end-date-${presentation.id}`}
                                name="end_date"
                                type="date"
                                {...dateInputLimits}
                                required
                                defaultValue={
                                  presentation.end_date
                                }
                                className={
                                  inputClass
                                }
                              />
                            </div>

                            <div>
                              <label
                                htmlFor={`location-${presentation.id}`}
                                className={
                                  labelClass
                                }
                              >
                                Location
                              </label>

                              <input
                                id={`location-${presentation.id}`}
                                name="location"
                                defaultValue={
                                  presentation.location ??
                                  ''
                                }
                                className={
                                  inputClass
                                }
                              />
                            </div>

                            <div>
                              <label
                                htmlFor={`paper-${presentation.id}`}
                                className={
                                  labelClass
                                }
                              >
                                Linked paper
                              </label>

                              <select
                                id={`paper-${presentation.id}`}
                                name="paper_id"
                                defaultValue={
                                  presentation.paper_id ??
                                  ''
                                }
                                className={
                                  inputClass
                                }
                              >
                                <option value="">
                                  No linked
                                  paper
                                </option>

                                {papers.map(
                                  (
                                    paper
                                  ) => (
                                    <option
                                      key={
                                        paper.id
                                      }
                                      value={
                                        paper.id
                                      }
                                    >
                                      {
                                        paper.short_title
                                      }
                                    </option>
                                  )
                                )}
                              </select>
                            </div>

                            <div className="md:col-span-2">
                              <label
                                htmlFor={`presentation-title-${presentation.id}`}
                                className={
                                  labelClass
                                }
                              >
                                Presentation
                                title
                              </label>

                              <input
                                id={`presentation-title-${presentation.id}`}
                                name="presentation_title"
                                defaultValue={
                                  presentation.presentation_title ??
                                  ''
                                }
                                className={
                                  inputClass
                                }
                              />
                            </div>

                            <div className="md:col-span-2">
                              <label
                                htmlFor={`authors-${presentation.id}`}
                                className={
                                  labelClass
                                }
                              >
                                Authors
                              </label>

                              <textarea
                                id={`authors-${presentation.id}`}
                                name="authors"
                                rows={3}
                                defaultValue={
                                  presentation.authors.join(
                                    '\n'
                                  )
                                }
                                className={
                                  inputClass
                                }
                              />

                              <p className="mt-1 text-xs text-oxford-ash">
                                Enter one
                                author per
                                line, in
                                presentation
                                order.
                              </p>
                            </div>

                            <div>
                              <label
                                htmlFor={`type-${presentation.id}`}
                                className={
                                  labelClass
                                }
                              >
                                Presentation
                                type
                              </label>

                              <select
                                id={`type-${presentation.id}`}
                                name="presentation_type"
                                required
                                defaultValue={
                                  presentation.presentation_type
                                }
                                className={
                                  inputClass
                                }
                              >
                                <option value="Conference paper">
                                  Conference paper
                                </option>
                                <option value="Keynote">
                                  Keynote
                                </option>
                                <option value="Workshop">
                                  Workshop
                                </option>
                                <option value="Guest lecture">Guest lecture</option>
                              </select>
                            </div>

                            <div>
                              <label
                                htmlFor={`url-${presentation.id}`}
                                className={
                                  labelClass
                                }
                              >
                                URL
                              </label>

                              <input
                                id={`url-${presentation.id}`}
                                name="url"
                                type="url"
                                defaultValue={
                                  presentation.url ??
                                  ''
                                }
                                className={
                                  inputClass
                                }
                              />
                            </div>

                            <fieldset className="md:col-span-2 rounded-lg border border-oxford-stone bg-white p-4">
                              <legend className="sr-only">
                                Planning and attendance
                              </legend>

                              <div className="text-sm font-medium text-oxford-charcoal">
                                Planning and attendance
                              </div>

                              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                                <label className="flex items-start gap-3 text-sm text-oxford-charcoal">
                                  <input
                                    type="checkbox"
                                    name="personal_attendance"
                                    defaultChecked={
                                      presentation.personal_attendance
                                    }
                                    className="mt-0.5 h-4 w-4 rounded border-oxford-stone"
                                  />

                                  <span>
                                    <span className="font-medium">
                                      Personal attendance
                                    </span>
                                    <span className="mt-1 block text-xs leading-5 text-oxford-ash">
                                      Exact conference dates count automatically in Planning.
                                    </span>
                                  </span>
                                </label>

                                <label className="flex items-start gap-3 text-sm text-oxford-charcoal">
                                  <input
                                    type="checkbox"
                                    name="involves_trip"
                                    defaultChecked={
                                      presentation.involves_trip
                                    }
                                    className="mt-0.5 h-4 w-4 rounded border-oxford-stone"
                                  />

                                  <span>
                                    <span className="font-medium">
                                      Involves trip
                                    </span>
                                    <span className="mt-1 block text-xs leading-5 text-oxford-ash">
                                      Adds one travel day before and one after the conference.
                                    </span>
                                  </span>
                                </label>
                              </div>
                            </fieldset>

                            <div className="md:col-span-2">
                              <label
                                htmlFor={`notes-${presentation.id}`}
                                className={
                                  labelClass
                                }
                              >
                                Notes
                              </label>

                              <textarea
                                id={`notes-${presentation.id}`}
                                name="notes"
                                rows={4}
                                defaultValue={
                                  presentation.notes ??
                                  ''
                                }
                                className={
                                  inputClass
                                }
                              />

                              <p className="mt-1 text-xs text-oxford-ash">
                                Dashboard-only;
                                notes are
                                private.
                              </p>
                            </div>
                          </div>

                          <div className="mt-5">
                            <Button type="submit">
                              Save
                              presentation
                            </Button>
                          </div>
                        </ActionForm>
                      </details>

                      <ConfirmAction
                        action={deleteConferencePresentation}
                        label="Delete presentation"
                        description="Permanently delete this presentation and its Project links."
                        className="mt-4"
                      >
                        <input
                          type="hidden"
                          name="presentation_id"
                          value={
                            presentation.id
                          }
                        />
                      </ConfirmAction>
                    </>
                  )}
                </Card>
              )
            }
          )
        )}
      </div>

      <div className="mt-6">
        <ListPagination
          label="Conferences"
          position="bottom"
          currentPage={currentPage}
          totalPages={totalPages}
          getPageHref={getPageHref}
        />
      </div>
    </div>
  )
}
