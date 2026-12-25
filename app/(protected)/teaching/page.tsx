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

import {
  createTeachingItem,
  deleteTeachingItem,
  updateTeachingItem,
  updateTeachingSeason,
} from './actions'

type TeachingPageProps = {
  searchParams: Promise<{
    error?: string
    created?: string
    saved?: string
    deleted?: string
    season?: string
    page?: string
    q?: string
    institution?: string
    role?: string
    level?: string
    current?: string
  }>
}

type TeachingLevel =
  | 'undergraduate'
  | 'master'
  | 'phd'

type TeachingRole =
  | 'Course Convenor'
  | 'Lecturer'
  | 'Tutor'
  | 'Thesis Supervisor'
  | 'Examiner'

type TeachingVisibility =
  | 'private'
  | 'public'

type TeachingRow = {
  id: string
  owner_id: string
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
  planning_months: number[]
  committed_days_per_week: number
  created_at: string
  updated_at: string
}

type TeachingMetadataRow = {
  teaching_id: string
  visibility: TeachingVisibility
  slug: string | null
  course_image_filename: string | null
}

type TeachingActivityLabelRow = {
  teaching_id: string
  activity_label_id: string
}

type ActivityLabelRow = {
  id: string
  name: string
  description: string | null
  is_active: boolean
  major_activity: string | null
}

type TeachingHoursRow = {
  teaching_id: string
  net_minutes: number | string
  session_count: number | string
}

type TeachingSettingsRow = {
  owner_id: string
  teaching_season_active: boolean
}

const inputClass =
  'w-full rounded-md border border-oxford-stone bg-white px-3 py-2 text-sm text-oxford-charcoal outline-none transition focus:border-oxford-blue focus:ring-1 focus:ring-oxford-blue'

const labelClass =
  'mb-1 block text-sm font-medium text-oxford-charcoal'

const TEACHING_PER_PAGE = 5

const levelLabels: Record<
  TeachingLevel,
  string
> = {
  undergraduate: 'Undergraduate',
  master: 'Master',
  phd: 'PhD',
}

const teachingRoleOptions: TeachingRole[] = [
  'Course Convenor',
  'Lecturer',
  'Tutor',
  'Thesis Supervisor',
  'Examiner',
]

const planningMonthOptions = [
  [1, 'Jan'],
  [2, 'Feb'],
  [3, 'Mar'],
  [4, 'Apr'],
  [5, 'May'],
  [6, 'Jun'],
  [7, 'Jul'],
  [8, 'Aug'],
  [9, 'Sep'],
  [10, 'Oct'],
  [11, 'Nov'],
  [12, 'Dec'],
] as const

function formatDuration(
  value: number
) {
  if (value <= 0) {
    return '0h'
  }

  const hours =
    Math.floor(
      value / 60
    )

  const minutes =
    value % 60

  if (
    hours > 0 &&
    minutes > 0
  ) {
    return (
      String(hours) +
      'h ' +
      String(minutes) +
      'm'
    )
  }

  if (hours > 0) {
    return String(hours) + 'h'
  }

  return String(minutes) + 'm'
}

function formatPeriod(
  item: Pick<
    TeachingRow,
    | 'start_year'
    | 'end_year'
    | 'is_current'
  >
) {
  if (item.is_current) {
    return (
      String(item.start_year) +
      '–present'
    )
  }

  if (
    item.end_year ===
    item.start_year
  ) {
    return String(
      item.start_year
    )
  }

  return (
    String(item.start_year) +
    '–' +
    String(
      item.end_year ?? '—'
    )
  )
}

function visibilityClass(
  visibility: TeachingVisibility
) {
  return visibility === 'public'
    ? 'border-sky-200 bg-sky-50 text-sky-900'
    : 'border-gray-300 bg-gray-100 text-gray-700'
}

export default async function TeachingPage({
  searchParams,
}: TeachingPageProps) {
  const access =
    await requireDashboardAccess()

  const params =
    await searchParams

  const searchQuery = params.q?.trim() ?? ''
  const normalisedQuery = searchQuery.toLowerCase()
  const currentFilter =
    ['current', 'historical'].includes(params.current ?? '')
      ? params.current!
      : 'all'

  const requestedPage =
    Number.parseInt(
      params.page ?? '1',
      10
    )

  const supabase =
    await createClient()

  const [
    teachingResult,
    metadataResult,
    teachingLabelsResult,
    labelsResult,
    hoursResult,
    settingsResult,
  ] = await Promise.all([
    supabase
      .from('teaching_portfolio')
      .select(`
        id,
        owner_id,
        name,
        institution,
        summary,
        role,
        start_year,
        end_year,
        is_current,
        levels,
        times_taught,
        student_count,
        planning_months,
        committed_days_per_week,
        created_at,
        updated_at
      `)
      .eq(
        'owner_id',
        access.ownerId
      ),

    supabase
      .from(
        'teaching_public_metadata'
      )
      .select(`
        teaching_id,
        visibility,
        slug,
        course_image_filename
      `),

    supabase
      .from(
        'teaching_activity_labels'
      )
      .select(
        'teaching_id, activity_label_id'
      ),

    supabase
      .from('activity_labels')
      .select(`
        id,
        name,
        description,
        is_active,
        major_activity
      `)
      .eq(
        'owner_id',
        access.ownerId
      )
      .eq(
        'is_break',
        false
      )
      .is('merged_into_id', null)
      .eq(
        'major_activity',
        'teaching'
      )
      .order(
        'name',
        {
          ascending: true,
        }
      ),

    supabase.rpc(
      'get_teaching_hours'
    ),

    supabase
      .from('teaching_settings')
      .select(
        'owner_id, teaching_season_active'
      )
      .eq(
        'owner_id',
        access.ownerId
      )
      .maybeSingle(),
  ])

  for (const [
    label,
    result,
  ] of [
    [
      'Teaching Portfolio',
      teachingResult,
    ],
    [
      'Teaching public metadata',
      metadataResult,
    ],
    [
      'Teaching activity labels',
      teachingLabelsResult,
    ],
    [
      'Teaching activity vocabulary',
      labelsResult,
    ],
    [
      'Teaching tracked hours',
      hoursResult,
    ],
    [
      'Teaching settings',
      settingsResult,
    ],
  ] as const) {
    if (result.error) {
      throw new Error(
        'Could not load ' +
          label +
          ': ' +
          result.error.message
      )
    }
  }

  const teachingItems =
    (teachingResult.data ??
      []) as TeachingRow[]

  const metadataRows =
    (metadataResult.data ??
      []) as TeachingMetadataRow[]

  const teachingLabelRows =
    (teachingLabelsResult.data ??
      []) as TeachingActivityLabelRow[]

  const activityLabels =
    (labelsResult.data ??
      []) as ActivityLabelRow[]

  const hoursRows =
    (hoursResult.data ??
      []) as TeachingHoursRow[]

  const teachingSettings =
    settingsResult.data as
      | TeachingSettingsRow
      | null

  const teachingSeasonActive =
    teachingSettings
      ?.teaching_season_active ??
    false

  const metadataByTeaching =
    new Map(
      metadataRows.map(
        (row) => [
          row.teaching_id,
          row,
        ]
      )
    )

  const labelsByTeaching =
    new Map<
      string,
      Set<string>
    >()

  for (
    const row of
    teachingLabelRows
  ) {
    const current =
      labelsByTeaching.get(
        row.teaching_id
      ) ??
      new Set<string>()

    current.add(
      row.activity_label_id
    )

    labelsByTeaching.set(
      row.teaching_id,
      current
    )
  }

  const teachingNameById =
    new Map(
      teachingItems.map(
        (item) => [
          item.id,
          item.name,
        ]
      )
    )

  const labelTeachingById =
    new Map(
      teachingLabelRows.map(
        (row) => [
          row.activity_label_id,
          row.teaching_id,
        ]
      )
    )

  const labelById =
    new Map(
      activityLabels.map(
        (label) => [
          label.id,
          label,
        ]
      )
    )

  const hoursByTeaching =
    new Map(
      hoursRows.map(
        (row) => [
          row.teaching_id,
          {
            minutes:
              Number(
                row.net_minutes
              ),
            sessions:
              Number(
                row.session_count
              ),
          },
        ]
      )
    )

  const institutions = [...new Set(
    teachingItems.map((item) => item.institution)
  )].sort((a, b) => a.localeCompare(b))

  const institutionFilter =
    params.institution && institutions.includes(params.institution)
      ? params.institution
      : 'all'

  const roleFilter =
    params.role === 'unassigned' ||
    teachingRoleOptions.includes(params.role as TeachingRole)
      ? params.role!
      : 'all'

  const levelFilter =
    ['undergraduate', 'master', 'phd'].includes(params.level ?? '')
      ? params.level!
      : 'all'

  const sortedTeaching = [
    ...teachingItems,
  ].filter((item) => (
    (!normalisedQuery ||
      [item.name, item.institution].join(' ').toLowerCase().includes(normalisedQuery)) &&
    (institutionFilter === 'all' || item.institution === institutionFilter) &&
    (roleFilter === 'all' ||
      (roleFilter === 'unassigned' ? item.role === null : item.role === roleFilter)) &&
    (levelFilter === 'all' || item.levels.includes(levelFilter as TeachingLevel)) &&
    (currentFilter === 'all' ||
      item.is_current === (currentFilter === 'current'))
  )).sort((a, b) => {
    if (
      a.is_current !==
      b.is_current
    ) {
      return a.is_current
        ? -1
        : 1
    }

    if (
      a.start_year !==
      b.start_year
    ) {
      return (
        b.start_year -
        a.start_year
      )
    }

    return a.name.localeCompare(
      b.name
    )
  })

  const totalPages =
    Math.max(
      1,
      Math.ceil(
        sortedTeaching.length /
          TEACHING_PER_PAGE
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
    TEACHING_PER_PAGE

  const paginatedTeaching =
    sortedTeaching.slice(
      pageStart,
      pageStart +
        TEACHING_PER_PAGE
    )

  const visibleStart =
    sortedTeaching.length === 0
      ? 0
      : pageStart + 1

  const visibleEnd =
    Math.min(
      pageStart +
        TEACHING_PER_PAGE,
      sortedTeaching.length
    )

  const getPageHref = (pageNumber: number) => {
    const query = new URLSearchParams()
    if (searchQuery) query.set('q', searchQuery)
    if (institutionFilter !== 'all') query.set('institution', institutionFilter)
    if (roleFilter !== 'all') query.set('role', roleFilter)
    if (levelFilter !== 'all') query.set('level', levelFilter)
    if (currentFilter !== 'all') query.set('current', currentFilter)
    if (pageNumber > 1) query.set('page', String(pageNumber))
    return query.size > 0 ? `/teaching?${query.toString()}` : '/teaching'
  }

  const isOwner =
    access.canEdit

  return (
    <div>
      <PageHeader
        title="Teaching"
        description="Manage a Teaching Portfolio, connect Teaching activity labels to courses, and curate the public teaching cards used by the academic website."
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
            ? 'Teaching Portfolio item created.'
            : params.saved
              ? 'Teaching Portfolio item saved.'
              : 'Teaching Portfolio item deleted.'}
        </div>
      )}
      {params.season && (
        <div className="mb-6 rounded-md border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
          {params.season === 'active'
            ? 'Teaching season activated.'
            : 'Teaching season deactivated.'}
        </div>
      )}



      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="font-serif text-xl font-semibold text-oxford-blue">
            Public teaching contract
          </h2>

          <p className="mt-2 text-sm leading-6 text-oxford-ash">
            Public Teaching Portfolio
            items are exposed through{' '}
            <code>
              list_public_teaching()
            </code>
            . The global Teaching
            season state is exposed
            separately through{' '}
            <code>
              get_public_teaching_settings()
            </code>
            .
          </p>

          <div className="mt-4 rounded-md border border-oxford-stone bg-oxford-off-white p-4 text-sm leading-6 text-oxford-charcoal">
            <p>
              Public: name,
              institution, summary,
              optional role, period,
              current status, one or
              more levels, times taught,
              cumulative students,
              optional slug, and course
              image filename.
            </p>

            <p className="mt-2">
              Private: Activity-label
              relationships, tracked
              hours, session counts,
              owner metadata, and
              internal IDs.
            </p>

            <p className="mt-2 text-xs text-oxford-ash">
              Course images use{' '}
              <code>
                /teaching/&lt;filename&gt;
              </code>{' '}
              in the academic website
              public directory.
            </p>
          </div>
        </Card>
        <Card>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-serif text-xl font-semibold text-oxford-blue">
                Teaching season
              </h2>

              <p className="mt-2 text-sm leading-6 text-oxford-ash">
                Global public status for
                whether Teaching season is
                currently active.
              </p>
            </div>

            {isOwner ? (
              <form
                action={
                  updateTeachingSeason
                }
              >
                <input
                  type="hidden"
                  name="teaching_season_active"
                  value={
                    teachingSeasonActive
                      ? 'false'
                      : 'true'
                  }
                />

                <button
                  type="submit"
                  className={
                    teachingSeasonActive
                      ? 'rounded-full border border-green-200 bg-green-50 px-2 py-0.5 text-[10px] font-medium text-green-800 transition hover:bg-green-100'
                      : 'rounded-full border border-gray-300 bg-gray-100 px-2 py-0.5 text-[10px] font-medium text-gray-700 transition hover:bg-gray-200'
                  }
                >
                  Teaching season ·{' '}
                  {teachingSeasonActive
                    ? 'On'
                    : 'Off'}
                </button>
              </form>
            ) : (
              <span
                className={
                  teachingSeasonActive
                    ? 'rounded-full border border-green-200 bg-green-50 px-2 py-0.5 text-[10px] font-medium text-green-800'
                    : 'rounded-full border border-gray-300 bg-gray-100 px-2 py-0.5 text-[10px] font-medium text-gray-700'
                }
              >
                Teaching season ·{' '}
                {teachingSeasonActive
                  ? 'On'
                  : 'Off'}
              </span>
            )}
          </div>

          <div className="mt-4 rounded-md border border-oxford-stone bg-oxford-off-white p-4 text-sm leading-6 text-oxford-charcoal">
            <p>
              External consumers can read{' '}
              <code>
                teaching_season_active
              </code>{' '}
              through{' '}
              <code>
                get_public_teaching_settings()
              </code>
              .
            </p>

            <p className="mt-2 text-xs text-oxford-ash">
              This is a global status and
              does not change individual
              course visibility or Planning
              months.
            </p>
          </div>
        </Card>
      </div>

        {isOwner && (
          <Card className="mt-6">
            <h2 className="font-serif text-xl font-semibold text-oxford-blue">
              Add course or activity
            </h2>

            <p className="mt-2 text-sm leading-6 text-oxford-ash">
              Use one portfolio item
              for the same course
              across cohorts. Link the
              Teaching activity labels
              used for its tracked
              work.
            </p>

            <ActionForm
              action={
                createTeachingItem
              }
              className="mt-5 space-y-5"
            >
              <div>
                <label
                  htmlFor="new-teaching-name"
                  className={labelClass}
                >
                  Course / activity
                  name
                </label>

                <input
                  id="new-teaching-name"
                  name="name"
                  required
                  maxLength={300}
                  className={inputClass}
                />
              </div>

              <div>
                <label
                  htmlFor="new-teaching-institution"
                  className={labelClass}
                >
                  University /
                  institution
                </label>

                <input
                  id="new-teaching-institution"
                  name="institution"
                  required
                  maxLength={300}
                  className={inputClass}
                />
              </div>

              <div>
                <label
                  htmlFor="new-teaching-role"
                  className={labelClass}
                >
                  Role
                </label>

                <select
                  id="new-teaching-role"
                  name="role"
                  defaultValue=""
                  className={inputClass}
                >
                  <option value="">
                    Not specified
                  </option>
                  {teachingRoleOptions.map(
                    (role) => (
                      <option
                        key={role}
                        value={role}
                      >
                        {role}
                      </option>
                    )
                  )}
                </select>

                <p className="mt-1 text-xs text-oxford-ash">
                  Optional. Public teaching
                  items expose this role to
                  the academic website.
                </p>
              </div>

              <div>
                <label
                  htmlFor="new-teaching-summary"
                  className={labelClass}
                >
                  Summary
                </label>

                <textarea
                  id="new-teaching-summary"
                  name="summary"
                  required
                  rows={5}
                  maxLength={4000}
                  className={inputClass}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="new-teaching-start-year"
                    className={labelClass}
                  >
                    Start year
                  </label>

                  <input
                    id="new-teaching-start-year"
                    name="start_year"
                    type="number"
                    min={1900}
                    max={2100}
                    required
                    className={inputClass}
                  />
                </div>

                <div>
                  <label
                    htmlFor="new-teaching-end-year"
                    className={labelClass}
                  >
                    End year
                  </label>

                  <input
                    id="new-teaching-end-year"
                    name="end_year"
                    type="number"
                    min={1900}
                    max={2100}
                    className={inputClass}
                  />

                  <p className="mt-1 text-xs text-oxford-ash">
                    Leave blank when
                    Still teaching is
                    selected.
                  </p>
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-sm font-medium text-oxford-charcoal">
                <input
                  name="is_current"
                  type="checkbox"
                  className="h-4 w-4 rounded border-oxford-stone"
                />
                Still teaching
              </label>

              <div className="grid gap-4 sm:grid-cols-3">
                <fieldset>
                  <legend
                    className={labelClass}
                  >
                    Level
                  </legend>

                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        'undergraduate',
                        'master',
                        'phd',
                      ] as TeachingLevel[]
                    ).map((level) => (
                      <label
                        key={level}
                        className="inline-flex items-center gap-2 rounded-md border border-oxford-stone bg-white px-3 py-2 text-sm text-oxford-charcoal"
                      >
                        <input
                          type="checkbox"
                          name="levels"
                          value={level}
                          defaultChecked={
                            level ===
                            'master'
                          }
                          className="h-4 w-4 rounded border-oxford-stone"
                        />
                        {
                          levelLabels[
                            level
                          ]
                        }
                      </label>
                    ))}
                  </div>
                </fieldset>

                <div>
                  <label
                    htmlFor="new-teaching-times"
                    className={labelClass}
                  >
                    Times taught
                  </label>

                  <input
                    id="new-teaching-times"
                    name="times_taught"
                    type="number"
                    min={1}
                    defaultValue={1}
                    required
                    className={inputClass}
                  />
                </div>

                <div>
                  <label
                    htmlFor="new-teaching-students"
                    className={labelClass}
                  >
                    Students
                  </label>

                  <input
                    id="new-teaching-students"
                    name="student_count"
                    type="number"
                    min={0}
                    defaultValue={0}
                    required
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="border-t border-oxford-stone pt-5">
                <h3 className="font-serif text-lg font-semibold text-oxford-blue">
                  Planning
                </h3>

                <p className="mt-1 text-xs leading-5 text-oxford-ash">
                  Active months repeat in every year covered by this Teaching Portfolio item. Planning converts 1 day/week to 2 committed days and 2 days/week to 4 committed days in each active half-month.
                </p>
              </div>

              <div>
                <label
                  htmlFor="new-teaching-committed-days"
                  className={labelClass}
                >
                  Committed days per week
                </label>

                <select
                  id="new-teaching-committed-days"
                  name="committed_days_per_week"
                  defaultValue="0"
                  className={inputClass}
                >
                  <option value="0">
                    0 days
                  </option>
                  <option value="1">
                    1 day
                  </option>
                  <option value="2">
                    2 days
                  </option>
                </select>
              </div>

              <fieldset>
                <legend className={labelClass}>
                  Active teaching months
                </legend>

                <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                  {planningMonthOptions.map(
                    ([month, label]) => (
                      <label
                        key={month}
                        className="inline-flex items-center gap-2 rounded-md border border-oxford-stone bg-white px-3 py-2 text-sm text-oxford-charcoal"
                      >
                        <input
                          type="checkbox"
                          name="planning_months"
                          value={month}
                          className="h-4 w-4 rounded border-oxford-stone"
                        />
                        {label}
                      </label>
                    )
                  )}
                </div>
              </fieldset>

              <div className="border-t border-oxford-stone pt-5">
                <h3 className="font-serif text-lg font-semibold text-oxford-blue">
                  Website
                </h3>

                <p className="mt-1 text-xs leading-5 text-oxford-ash">
                  Public cards expose
                  the course information
                  above, but never
                  activity labels,
                  tracked hours, or
                  session counts.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="new-teaching-visibility"
                    className={labelClass}
                  >
                    Website visibility
                  </label>

                  <select
                    id="new-teaching-visibility"
                    name="visibility"
                    defaultValue="private"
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

                <div>
                  <label
                    htmlFor="new-teaching-slug"
                    className={labelClass}
                  >
                    Public slug
                  </label>

                  <input
                    id="new-teaching-slug"
                    name="slug"
                    type="text"
                    placeholder="optional-stable-key"
                    className={inputClass}
                  />

                  <p className="mt-1 text-xs text-oxford-ash">
                    Optional; public
                    teaching cards do
                    not require a
                    detail-page route.
                  </p>
                </div>
              </div>

              <div>
                <label
                  htmlFor="new-teaching-image"
                  className={labelClass}
                >
                  Course image filename
                </label>

                <input
                  id="new-teaching-image"
                  name="course_image_filename"
                  type="text"
                  placeholder="course-image.png"
                  className={inputClass}
                />

                <p className="mt-1 text-xs leading-5 text-oxford-ash">
                  Static asset filename
                  only. The academic
                  website resolves it
                  under{' '}
                  <code>
                    /teaching/&lt;filename&gt;
                  </code>
                  .
                </p>
              </div>

              <details className="rounded-lg border border-oxford-stone bg-oxford-off-white p-4">
                <summary className="cursor-pointer text-sm font-medium text-oxford-blue">
                  Teaching activity
                  labels
                </summary>

                {activityLabels.length >
                0 ? (
                  <div className="mt-4 grid gap-2">
                    {activityLabels.map(
                      (label) => {
                        const assignedTeachingId =
                          labelTeachingById.get(
                            label.id
                          )

                        return (
                          <label
                            key={label.id}
                            className="flex items-start gap-2 rounded-md bg-white px-3 py-2 text-sm"
                          >
                            <input
                              type="checkbox"
                              name="activity_label_ids"
                              value={
                                label.id
                              }
                              disabled={
                                Boolean(
                                  assignedTeachingId
                                )
                              }
                              className="mt-0.5 h-4 w-4"
                            />

                            <span>
                              <span className="font-medium text-oxford-charcoal">
                                {
                                  label.name
                                }
                              </span>

                              {!label.is_active && (
                                <span className="ml-2 text-xs text-oxford-ash">
                                  Inactive
                                </span>
                              )}

                              {assignedTeachingId && (
                                <span className="mt-1 block text-xs text-oxford-ash">
                                  Already assigned
                                  to{' '}
                                  {teachingNameById.get(
                                    assignedTeachingId
                                  ) ??
                                    'another course'}
                                  .
                                </span>
                              )}

                              {label.description && (
                                <span className="mt-1 block text-xs text-oxford-ash">
                                  {
                                    label.description
                                  }
                                </span>
                              )}
                            </span>
                          </label>
                        )
                      }
                    )}
                  </div>
                ) : (
                  <p className="mt-3 text-sm text-oxford-ash">
                    No activity labels
                    are currently
                    classified as
                    Teaching in Hours.
                  </p>
                )}
              </details>

              <Button type="submit">
                Add teaching item
              </Button>
            </ActionForm>
          </Card>
        )}


      <form
        key={[
          searchQuery,
          institutionFilter,
          roleFilter,
          levelFilter,
          currentFilter,
        ].join('|')}
        method="get"
        className="mt-8 rounded-lg border border-oxford-stone bg-white p-4"
      >
        <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-5">
          <div>
            <label htmlFor="teaching-search" className={labelClass}>Search</label>
            <input
              id="teaching-search"
              name="q"
              type="search"
              defaultValue={searchQuery}
              placeholder="Course title or institution"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="teaching-institution" className={labelClass}>Institution</label>
            <select id="teaching-institution" name="institution" defaultValue={institutionFilter} className={inputClass}>
              <option value="all">All institutions</option>
              {institutions.map((institution) => (
                <option key={institution} value={institution}>{institution}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="teaching-role" className={labelClass}>Role</label>
            <select id="teaching-role" name="role" defaultValue={roleFilter} className={inputClass}>
              <option value="all">All roles</option>
              {teachingRoleOptions.map((role) => (
                <option key={role} value={role}>{role}</option>
              ))}
              <option value="unassigned">Not specified</option>
            </select>
          </div>
          <div>
            <label htmlFor="teaching-level" className={labelClass}>Level</label>
            <select id="teaching-level" name="level" defaultValue={levelFilter} className={inputClass}>
              <option value="all">All levels</option>
              {(Object.keys(levelLabels) as TeachingLevel[]).map((level) => (
                <option key={level} value={level}>{levelLabels[level]}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="teaching-current" className={labelClass}>Period</label>
            <select id="teaching-current" name="current" defaultValue={currentFilter} className={inputClass}>
              <option value="all">Current and historical</option>
              <option value="current">Current</option>
              <option value="historical">Historical</option>
            </select>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button type="submit">Apply filters</Button>
          <ButtonLink href="/teaching" variant="secondary">Reset</ButtonLink>
        </div>
      </form>

      <section className="mt-8">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-oxford-blue">
              Teaching Portfolio
            </h2>

            <p className="mt-1 text-sm text-oxford-ash">
              Showing{' '}
              {visibleStart ===
              visibleEnd
                ? visibleStart
                : String(
                    visibleStart
                  ) +
                  '–' +
                  String(
                    visibleEnd
                  )}{' '}
              of{' '}
              {sortedTeaching.length}{' '}
              {sortedTeaching.length ===
              1
                ? 'course or activity'
                : 'courses or activities'}
            </p>
          </div>
        </div>

      <div className="mb-4 mt-4">
        <ListPagination
          label="Teaching"
          position="top"
          currentPage={currentPage}
          totalPages={totalPages}
          getPageHref={getPageHref}
        />
      </div>

        {sortedTeaching.length ===
        0 ? (
          <Card>
            <p className="text-sm text-oxford-ash">
              {teachingItems.length === 0
                ? 'No Teaching Portfolio items yet.'
                : 'No Teaching items match these filters.'}
            </p>
          </Card>
        ) : (
          <div className="space-y-5">
            {paginatedTeaching.map(
              (item) => {
                const metadata =
                  metadataByTeaching.get(
                    item.id
                  ) ??
                  ({
                    teaching_id:
                      item.id,
                    visibility:
                      'private',
                    slug: null,
                    course_image_filename:
                      null,
                  } satisfies TeachingMetadataRow)

                const linkedLabelIds =
                  labelsByTeaching.get(
                    item.id
                  ) ??
                  new Set<string>()

                const linkedLabels =
                  [
                    ...linkedLabelIds,
                  ]
                    .map((id) =>
                      labelById.get(id)
                    )
                    .filter(
                      (
                        label
                      ): label is ActivityLabelRow =>
                        Boolean(label)
                    )
                    .sort((a, b) =>
                      a.name.localeCompare(
                        b.name
                      )
                    )

                const tracked =
                  hoursByTeaching.get(
                    item.id
                  ) ?? {
                    minutes: 0,
                    sessions: 0,
                  }

                return (
                  <Card
                    key={item.id}
                    className={
                      params.saved ===
                      item.id
                        ? 'ring-2 ring-green-200'
                        : ''
                    }
                  >
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-serif text-xl font-semibold text-oxford-blue">
                            {item.name}
                          </h3>

                          {item.levels.map(
                            (level) => (
                              <span
                                key={
                                  level
                                }
                                className="rounded-full border border-oxford-stone bg-oxford-off-white px-2 py-0.5 text-xs font-medium text-oxford-charcoal"
                              >
                                {
                                  levelLabels[
                                    level
                                  ]
                                }
                              </span>
                            )
                          )}

                          <span
                            className={
                              'rounded-full border px-2 py-0.5 text-xs font-medium ' +
                              visibilityClass(
                                metadata.visibility
                              )
                            }
                          >
                            {metadata.visibility ===
                            'public'
                              ? 'Public'
                              : 'Private'}
                          </span>

                          {item.is_current && (
                            <span className="rounded-full border border-green-200 bg-green-50 px-2 py-0.5 text-xs font-medium text-green-800">
                              Current
                            </span>
                          )}
                        </div>

                        <p className="mt-1 text-sm font-medium text-oxford-charcoal">
                          {item.institution}
                        </p>

                        {item.role && (
                          <p className="mt-1 text-sm text-oxford-ash">
                            Role:{' '}
                            <span className="text-oxford-charcoal">
                              {item.role}
                            </span>
                          </p>
                        )}

                        <p className="mt-1 text-sm text-oxford-ash">
                          Planning:{' '}
                          <span className="text-oxford-charcoal">
                            {item.committed_days_per_week > 0 &&
                            item.planning_months.length > 0
                              ? item.committed_days_per_week +
                                (item.committed_days_per_week === 1
                                  ? ' day/week · '
                                  : ' days/week · ') +
                                item.planning_months
                                  .map(
                                    (month) =>
                                      planningMonthOptions.find(
                                        ([value]) =>
                                          value === month
                                      )?.[1] ??
                                      String(month)
                                  )
                                  .join(', ')
                              : 'Not scheduled'}
                          </span>
                        </p>

                        <p className="mt-1 text-sm text-oxford-ash">
                          {formatPeriod(
                            item
                          )}
                          {' · '}
                          {item.times_taught}{' '}
                          {item.times_taught ===
                          1
                            ? 'time taught'
                            : 'times taught'}
                          {' · '}
                          {item.student_count}{' '}
                          {item.student_count ===
                          1
                            ? 'student'
                            : 'students'}
                        </p>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-right">
                        <div className="rounded-md border border-oxford-stone bg-oxford-off-white px-3 py-2">
                          <div className="text-xs uppercase tracking-wide text-oxford-ash">
                            Tracked
                          </div>
                          <div className="mt-1 font-medium text-oxford-charcoal">
                            {formatDuration(
                              tracked.minutes
                            )}
                          </div>
                        </div>

                        <div className="rounded-md border border-oxford-stone bg-oxford-off-white px-3 py-2">
                          <div className="text-xs uppercase tracking-wide text-oxford-ash">
                            Sessions
                          </div>
                          <div className="mt-1 font-medium text-oxford-charcoal">
                            {
                              tracked.sessions
                            }
                          </div>
                        </div>
                      </div>
                    </div>

                    <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-oxford-charcoal">
                      {item.summary}
                    </p>

                    <div className="mt-5 grid gap-5 md:grid-cols-2">
                      <div>
                        <h4 className="font-serif text-lg font-semibold text-oxford-blue">
                          Teaching activity
                          labels
                        </h4>

                        {linkedLabels.length >
                        0 ? (
                          <ul className="mt-2 space-y-1 text-sm text-oxford-charcoal">
                            {linkedLabels.map(
                              (label) => (
                                <li
                                  key={
                                    label.id
                                  }
                                >
                                  {label.name}
                                  {!label.is_active
                                    ? ' (inactive)'
                                    : ''}
                                </li>
                              )
                            )}
                          </ul>
                        ) : (
                          <p className="mt-2 text-sm text-oxford-ash">
                            No Teaching
                            activity labels
                            linked.
                          </p>
                        )}
                      </div>

                      <div>
                        <h4 className="font-serif text-lg font-semibold text-oxford-blue">
                          Website
                        </h4>

                        <dl className="mt-2 space-y-1 text-sm">
                          <div>
                            <dt className="inline text-oxford-ash">
                              Slug:{' '}
                            </dt>
                            <dd className="inline text-oxford-charcoal">
                              {metadata.slug ??
                                '—'}
                            </dd>
                          </div>

                          <div>
                            <dt className="inline text-oxford-ash">
                              Image:{' '}
                            </dt>
                            <dd className="inline text-oxford-charcoal">
                              {metadata.course_image_filename ??
                                '—'}
                            </dd>
                          </div>
                        </dl>

                        {metadata.course_image_filename && (
                          <p className="mt-2 text-xs text-oxford-ash">
                            Public path:{' '}
                            <code>
                              {'/teaching/' +
                                metadata.course_image_filename}
                            </code>
                          </p>
                        )}
                      </div>
                    </div>

                    {isOwner && (
                      <details className="mt-6 rounded-lg border border-oxford-stone bg-oxford-off-white p-4">
                        <summary className="cursor-pointer text-sm font-medium text-oxford-blue">
                          Edit teaching item
                        </summary>

                        <ActionForm
                          action={
                            updateTeachingItem
                          }
                          className="mt-5 space-y-5"
                        >
                          <input
                            type="hidden"
                            name="teaching_id"
                            value={
                              item.id
                            }
                          />

                          <div>
                            <label
                              htmlFor={
                                'teaching-name-' +
                                item.id
                              }
                              className={
                                labelClass
                              }
                            >
                              Course /
                              activity name
                            </label>

                            <input
                              id={
                                'teaching-name-' +
                                item.id
                              }
                              name="name"
                              required
                              maxLength={300}
                              defaultValue={
                                item.name
                              }
                              className={
                                inputClass
                              }
                            />
                          </div>

                          <div>
                            <label
                              htmlFor={
                                'teaching-institution-' +
                                item.id
                              }
                              className={
                                labelClass
                              }
                            >
                              University /
                              institution
                            </label>

                            <input
                              id={
                                'teaching-institution-' +
                                item.id
                              }
                              name="institution"
                              required
                              maxLength={300}
                              defaultValue={
                                item.institution
                              }
                              className={
                                inputClass
                              }
                            />
                          </div>

                          <div>
                            <label
                              htmlFor={
                                'teaching-role-' +
                                item.id
                              }
                              className={
                                labelClass
                              }
                            >
                              Role
                            </label>

                            <select
                              id={
                                'teaching-role-' +
                                item.id
                              }
                              name="role"
                              defaultValue={
                                item.role ??
                                ''
                              }
                              className={
                                inputClass
                              }
                            >
                              <option value="">
                                Not specified
                              </option>
                              {teachingRoleOptions.map(
                                (role) => (
                                  <option
                                    key={role}
                                    value={role}
                                  >
                                    {role}
                                  </option>
                                )
                              )}
                            </select>
                          </div>

                          <div>
                            <label
                              htmlFor={
                                'teaching-summary-' +
                                item.id
                              }
                              className={
                                labelClass
                              }
                            >
                              Summary
                            </label>

                            <textarea
                              id={
                                'teaching-summary-' +
                                item.id
                              }
                              name="summary"
                              required
                              rows={5}
                              maxLength={4000}
                              defaultValue={
                                item.summary
                              }
                              className={
                                inputClass
                              }
                            />
                          </div>

                          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            <div>
                              <label
                                htmlFor={
                                  'teaching-start-' +
                                  item.id
                                }
                                className={
                                  labelClass
                                }
                              >
                                Start year
                              </label>

                              <input
                                id={
                                  'teaching-start-' +
                                  item.id
                                }
                                name="start_year"
                                type="number"
                                min={1900}
                                max={2100}
                                required
                                defaultValue={
                                  item.start_year
                                }
                                className={
                                  inputClass
                                }
                              />
                            </div>

                            <div>
                              <label
                                htmlFor={
                                  'teaching-end-' +
                                  item.id
                                }
                                className={
                                  labelClass
                                }
                              >
                                End year
                              </label>

                              <input
                                id={
                                  'teaching-end-' +
                                  item.id
                                }
                                name="end_year"
                                type="number"
                                min={1900}
                                max={2100}
                                defaultValue={
                                  item.end_year ??
                                  ''
                                }
                                className={
                                  inputClass
                                }
                              />
                            </div>

                            <div>
                              <label
                                htmlFor={
                                  'teaching-times-' +
                                  item.id
                                }
                                className={
                                  labelClass
                                }
                              >
                                Times taught
                              </label>

                              <input
                                id={
                                  'teaching-times-' +
                                  item.id
                                }
                                name="times_taught"
                                type="number"
                                min={1}
                                required
                                defaultValue={
                                  item.times_taught
                                }
                                className={
                                  inputClass
                                }
                              />
                            </div>

                            <div>
                              <label
                                htmlFor={
                                  'teaching-students-' +
                                  item.id
                                }
                                className={
                                  labelClass
                                }
                              >
                                Students
                              </label>

                              <input
                                id={
                                  'teaching-students-' +
                                  item.id
                                }
                                name="student_count"
                                type="number"
                                min={0}
                                required
                                defaultValue={
                                  item.student_count
                                }
                                className={
                                  inputClass
                                }
                              />
                            </div>
                          </div>

                          <div className="grid gap-4 sm:grid-cols-2">
                            <fieldset>
                              <legend
                                className={
                                  labelClass
                                }
                              >
                                Level
                              </legend>

                              <div className="flex flex-wrap gap-2">
                                {(
                                  [
                                    'undergraduate',
                                    'master',
                                    'phd',
                                  ] as TeachingLevel[]
                                ).map(
                                  (
                                    level
                                  ) => (
                                    <label
                                      key={
                                        level
                                      }
                                      className="inline-flex items-center gap-2 rounded-md border border-oxford-stone bg-white px-3 py-2 text-sm text-oxford-charcoal"
                                    >
                                      <input
                                        type="checkbox"
                                        name="levels"
                                        value={
                                          level
                                        }
                                        defaultChecked={item.levels.includes(
                                          level
                                        )}
                                        className="h-4 w-4 rounded border-oxford-stone"
                                      />
                                      {
                                        levelLabels[
                                          level
                                        ]
                                      }
                                    </label>
                                  )
                                )}
                              </div>
                            </fieldset>

                            <label className="mt-7 inline-flex items-center gap-2 text-sm font-medium text-oxford-charcoal">
                              <input
                                name="is_current"
                                type="checkbox"
                                defaultChecked={
                                  item.is_current
                                }
                                className="h-4 w-4 rounded border-oxford-stone"
                              />
                              Still teaching
                            </label>
                          </div>

                          <div className="border-t border-oxford-stone pt-5">
                            <h4 className="font-serif text-lg font-semibold text-oxford-blue">
                              Planning
                            </h4>

                            <p className="mt-1 text-xs leading-5 text-oxford-ash">
                              Checked months repeat in every covered year. Changing this schedule resets the per-period FlowSavvy/Calendar state.
                            </p>
                          </div>

                          <div>
                            <label
                              htmlFor={
                                'teaching-committed-days-' +
                                item.id
                              }
                              className={
                                labelClass
                              }
                            >
                              Committed days per week
                            </label>

                            <select
                              id={
                                'teaching-committed-days-' +
                                item.id
                              }
                              name="committed_days_per_week"
                              defaultValue={String(
                                item.committed_days_per_week
                              )}
                              className={
                                inputClass
                              }
                            >
                              <option value="0">
                                0 days
                              </option>
                              <option value="1">
                                1 day
                              </option>
                              <option value="2">
                                2 days
                              </option>
                            </select>
                          </div>

                          <fieldset>
                            <legend
                              className={
                                labelClass
                              }
                            >
                              Active teaching months
                            </legend>

                            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                              {planningMonthOptions.map(
                                ([month, label]) => (
                                  <label
                                    key={
                                      month
                                    }
                                    className="inline-flex items-center gap-2 rounded-md border border-oxford-stone bg-white px-3 py-2 text-sm text-oxford-charcoal"
                                  >
                                    <input
                                      type="checkbox"
                                      name="planning_months"
                                      value={
                                        month
                                      }
                                      defaultChecked={item.planning_months.includes(
                                        month
                                      )}
                                      className="h-4 w-4 rounded border-oxford-stone"
                                    />
                                    {
                                      label
                                    }
                                  </label>
                                )
                              )}
                            </div>
                          </fieldset>

                          <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                              <label
                                htmlFor={
                                  'teaching-visibility-' +
                                  item.id
                                }
                                className={
                                  labelClass
                                }
                              >
                                Website
                                visibility
                              </label>

                              <select
                                id={
                                  'teaching-visibility-' +
                                  item.id
                                }
                                name="visibility"
                                defaultValue={
                                  metadata.visibility
                                }
                                className={
                                  inputClass
                                }
                              >
                                <option value="private">
                                  Private
                                </option>
                                <option value="public">
                                  Public
                                </option>
                              </select>
                            </div>

                            <div>
                              <label
                                htmlFor={
                                  'teaching-slug-' +
                                  item.id
                                }
                                className={
                                  labelClass
                                }
                              >
                                Public slug
                              </label>

                              <input
                                id={
                                  'teaching-slug-' +
                                  item.id
                                }
                                name="slug"
                                type="text"
                                defaultValue={
                                  metadata.slug ??
                                  ''
                                }
                                className={
                                  inputClass
                                }
                              />

                              <p className="mt-1 text-xs text-oxford-ash">
                                Optional.
                              </p>
                            </div>
                          </div>

                          <div>
                            <label
                              htmlFor={
                                'teaching-image-' +
                                item.id
                              }
                              className={
                                labelClass
                              }
                            >
                              Course image
                              filename
                            </label>

                            <input
                              id={
                                'teaching-image-' +
                                item.id
                              }
                              name="course_image_filename"
                              type="text"
                              defaultValue={
                                metadata.course_image_filename ??
                                ''
                              }
                              placeholder="course-image.png"
                              className={
                                inputClass
                              }
                            />

                            <p className="mt-1 text-xs text-oxford-ash">
                              Academic
                              website path:{' '}
                              <code>
                                /teaching/&lt;filename&gt;
                              </code>
                            </p>
                          </div>

                          <details className="rounded-lg border border-oxford-stone bg-white p-4">
                            <summary className="cursor-pointer text-sm font-medium text-oxford-blue">
                              Teaching
                              activity labels (
                              {
                                linkedLabelIds.size
                              }
                              )
                            </summary>

                            {activityLabels.length >
                            0 ? (
                              <div className="mt-4 grid gap-2 md:grid-cols-2">
                                {activityLabels.map(
                                  (
                                    label
                                  ) => {
                                    const assignedTeachingId =
                                      labelTeachingById.get(
                                        label.id
                                      )

                                    const assignedElsewhere =
                                      Boolean(
                                        assignedTeachingId &&
                                        assignedTeachingId !==
                                          item.id
                                      )

                                    return (
                                      <label
                                        key={
                                          label.id
                                        }
                                        className="flex items-start gap-2 rounded-md bg-oxford-off-white px-3 py-2 text-sm"
                                      >
                                        <input
                                          type="checkbox"
                                          name="activity_label_ids"
                                          value={
                                            label.id
                                          }
                                          defaultChecked={
                                            linkedLabelIds.has(
                                              label.id
                                            )
                                          }
                                          disabled={
                                            assignedElsewhere
                                          }
                                          className="mt-0.5 h-4 w-4"
                                        />

                                        <span>
                                          <span className="font-medium text-oxford-charcoal">
                                            {
                                              label.name
                                            }
                                          </span>

                                          {!label.is_active && (
                                            <span className="ml-2 text-xs text-oxford-ash">
                                              Inactive
                                            </span>
                                          )}

                                          {assignedElsewhere && (
                                            <span className="mt-1 block text-xs text-oxford-ash">
                                              Assigned
                                              to{' '}
                                              {teachingNameById.get(
                                                assignedTeachingId!
                                              ) ??
                                                'another course'}
                                              .
                                            </span>
                                          )}
                                        </span>
                                      </label>
                                    )
                                  }
                                )}
                              </div>
                            ) : (
                              <p className="mt-3 text-sm text-oxford-ash">
                                No Teaching
                                activity labels
                                available.
                              </p>
                            )}
                          </details>

                          <Button
                            type="submit"
                          >
                            Save teaching item
                          </Button>
                        </ActionForm>

                        <ConfirmAction
                          action={deleteTeachingItem}
                          label="Delete teaching item"
                          description="Permanently delete this teaching item and its public details."
                          className="mt-4 border-t border-oxford-stone pt-4"
                        >
                          <input
                            type="hidden"
                            name="teaching_id"
                            value={
                              item.id
                            }
                          />
                        </ConfirmAction>
                      </details>
                    )}
                  </Card>
                )
              }
            )}
          </div>
        )}

        <div className="mt-6">
        <ListPagination
          label="Teaching"
          position="bottom"
          currentPage={currentPage}
          totalPages={totalPages}
          getPageHref={getPageHref}
        />
      </div>
      </section>
    </div>
  )
}
