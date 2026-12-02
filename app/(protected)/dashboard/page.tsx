import {
  getCalendarDisplaySummary,
  getCatholicCalendarState,
} from '@bgonzalezbustamante/catholic-calendar'
import Link from 'next/link'

import CatholicCalendarDisplay from '@/components/dashboard/catholic-calendar-display'
import CrossModuleAnalyticsSection from '@/components/dashboard/cross-module-analytics-section'
import PageHeader from '@/components/page-header'
import ButtonLink from '@/components/ui/button-link'
import StatusBadge from '@/components/ui/status-badge'
import {
  requireDashboardAccess,
} from '@/lib/auth/dashboard-access'
import { selectAllRows } from '@/lib/supabase/select-all-rows'
import { createClient } from '@/lib/supabase/server'

import {
  type TimeAnalyticsDailyLog,
  formatDuration,
  getMonthEnd,
  getMonthStart,
  getWeekEnd,
  getWeekStart,
  parseDate,
  summarisePeriod,
} from '@/lib/hours/analytics'

import {
  updateAcademicWebsiteCalendarStatus,
  updateCalendarStressTest,
} from './actions'

type PaperStatus =
  | 'writing'
  | 'under-review'
  | 'revise-round'
  | 'published'
  | 'reframing'
  | 'vor-typesetting'
  | 'standby'
  | 'deprecated'

type PaperRow = {
  id: string
  short_title: string
  title: string
  status: PaperStatus
  revision_round: number | null
  archived_at: string | null
  updated_at: string
}

type MilestoneRow = {
  paper_id: string
  title: string
  target_date: string | null
  committed_days: number | null
  flowsavvy_added: boolean
}

type DailyLogRow = {
  id: string
  log_date: string
  coffee_count: number
}

type WorkSessionRow = {
  daily_log_id: string
  paper_id: string | null
  start_time: string
  end_time: string
  activity_labels:
    | {
        is_break: boolean
      }
    | {
        is_break: boolean
      }[]
    | null
}

type DashboardPageProps = {
  searchParams: Promise<{
    year?: string
    calendar?: string
    calendar_error?: string
  }>
}

const PAPER_ATTENTION_STATUS_PRIORITY: Record<
  PaperStatus,
  number
> = {
  'revise-round': 0,
  reframing: 1,
  writing: 2,
  'vor-typesetting': 3,
  'under-review': 4,
  published: 5,
  standby: 5,
  deprecated: 5,
}

function getAmsterdamDate() {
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
      parts.map(
        (part) => [
          part.type,
          part.value,
        ]
      )
    )

  return `${values.year}-${values.month}-${values.day}`
}

function getIsBreak(
  activityLabels:
    | {
        is_break: boolean
      }
    | {
        is_break: boolean
      }[]
    | null
) {
  const label =
    Array.isArray(
      activityLabels
    )
      ? activityLabels[0]
      : activityLabels

  return (
    label?.is_break ??
    false
  )
}

function formatDate(
  value: string | null
) {
  if (!value) {
    return 'No date'
  }

  return new Intl.DateTimeFormat(
    'en-GB',
    {
      timeZone: 'UTC',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }
  ).format(
    parseDate(value)
  )
}

function formatCatholicCalendarDate(
  value: string
) {
  return new Intl.DateTimeFormat(
    'en-GB',
    {
      timeZone: 'UTC',
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }
  ).format(
    parseDate(value)
  )
}

function getDaysBetween(
  from: string,
  to: string
) {
  return Math.round(
    (
      parseDate(to).getTime() -
      parseDate(from).getTime()
    ) /
      (
        24 *
        60 *
        60 *
        1000
      )
  )
}

function getDeadlineCue(
  today: string,
  targetDate: string
) {
  const days =
    getDaysBetween(
      today,
      targetDate
    )

  if (days < 0) {
    return {
      label: `${-days} ${
        days === -1
          ? 'day'
          : 'days'
      } overdue`,
      className:
        'font-medium text-orange-800',
    }
  }

  if (days === 0) {
    return {
      label: 'due today',
      className:
        'font-medium text-oxford-blue',
    }
  }

  return {
    label: `in ${days} ${
      days === 1
        ? 'day'
        : 'days'
    }`,
    className:
      'text-oxford-ash',
  }
}

function getWorkloadPresentation(
  grossMinutes: number
) {
  const hours =
    grossMinutes /
    60

  if (hours < 30) {
    return {
      label:
        'Below range',
      className:
        'border-orange-200 bg-orange-50',
      headingClass:
        'text-orange-800',
      valueClass:
        'text-orange-900',
      detailClass:
        'text-orange-800',
    }
  }

  if (hours < 40) {
    return {
      label:
        'Approaching range',
      className:
        'border-yellow-200 bg-yellow-50',
      headingClass:
        'text-yellow-800',
      valueClass:
        'text-yellow-900',
      detailClass:
        'text-yellow-800',
    }
  }

  if (hours < 60) {
    return {
      label:
        'Within range',
      className:
        'border-green-200 bg-green-50',
      headingClass:
        'text-green-800',
      valueClass:
        'text-green-900',
      detailClass:
        'text-green-800',
    }
  }

  if (hours < 90) {
    return {
      label:
        'Above range',
      className:
        'border-yellow-200 bg-yellow-50',
      headingClass:
        'text-yellow-800',
      valueClass:
        'text-yellow-900',
      detailClass:
        'text-yellow-800',
    }
  }

  return {
    label:
      'Very high',
    className:
      'border-orange-200 bg-orange-50',
    headingClass:
      'text-orange-800',
    valueClass:
      'text-orange-900',
    detailClass:
      'text-orange-800',
  }
}

function getCoffeePresentation(
  highCoffeeDays: number
) {
  if (
    highCoffeeDays >= 3
  ) {
    return {
      label:
        'High frequency',
      className:
        'border-orange-200 bg-orange-50',
      headingClass:
        'text-orange-800',
      valueClass:
        'text-orange-900',
      detailClass:
        'text-orange-800',
    }
  }

  return {
    label:
      'Within range',
    className:
      'border-green-200 bg-green-50',
    headingClass:
      'text-green-800',
    valueClass:
      'text-green-900',
    detailClass:
      'text-green-800',
  }
}

export default async function DashboardPage({
  searchParams,
}: DashboardPageProps) {
  const params =
    await searchParams

  const access =
    await requireDashboardAccess()

  const today =
    getAmsterdamDate()

  const calendarDisplay =
    getCalendarDisplaySummary(
      getCatholicCalendarState(
        today
      )
    )

  const currentYear =
    Number(
      today.slice(
        0,
        4
      )
    )

  const requestedYear =
    Number.parseInt(
      params.year ?? '',
      10
    )

  const analyticsYear =
    Number.isInteger(
      requestedYear
    ) &&
    requestedYear >= 2000 &&
    requestedYear <= 2100
      ? requestedYear
      : currentYear

  const weekStart =
    getWeekStart(
      today
    )

  const weekEnd =
    getWeekEnd(
      today
    )

  const monthStart =
    getMonthStart(
      today
    )

  const monthEnd =
    getMonthEnd(
      today
    )

  const dataStart =
    [
      weekStart,
      monthStart,
    ].sort()[0]

  const dataEnd =
    [
      weekEnd,
      monthEnd,
    ].sort()[1]

  const supabase =
    await createClient()

  const [
    papersResult,
    dailyLogsResult,
    calendarSettingsResult,
  ] = await Promise.all([
    supabase
      .from('papers')
      .select(`
        id,
        short_title,
        title,
        status,
        revision_round,
        archived_at,
        updated_at
      `)
      .order(
        'updated_at',
        {
          ascending: false,
        }
      ),

    supabase
      .from(
        'daily_logs'
      )
      .select(`
        id,
        log_date,
        coffee_count
      `)
      .gte(
        'log_date',
        dataStart
      )
      .lte(
        'log_date',
        dataEnd
      )
      .order(
        'log_date',
        {
          ascending: true,
        }
      ),

    supabase
      .from(
        'calendar_settings'
      )
      .select(
        'owner_id, catholic_calendar_active, stress_test_active'
      )
      .eq(
        'owner_id',
        access.ownerId
      )
      .maybeSingle(),
  ])

  if (
    papersResult.error
  ) {
    throw new Error(
      `Could not load dashboard papers: ${papersResult.error.message}`
    )
  }

  if (
    dailyLogsResult.error
  ) {
    throw new Error(
      `Could not load dashboard working hours: ${dailyLogsResult.error.message}`
    )
  }

  if (
    calendarSettingsResult.error
  ) {
    throw new Error(
      `Could not load dashboard Catholic Calendar settings: ${calendarSettingsResult.error.message}`
    )
  }

  const catholicCalendarActive =
    calendarSettingsResult
      .data
      ?.catholic_calendar_active ??
    false

  const calendarStressTestActive =
    calendarSettingsResult
      .data
      ?.stress_test_active ??
    false

  const papers =
    (papersResult.data ??
      []) as PaperRow[]

  const activePapers =
    papers.filter(
      (paper) =>
        paper.archived_at ===
        null
    )

  const activePaperIds =
    activePapers.map(
      (paper) =>
        paper.id
    )

  const dailyLogs =
    (dailyLogsResult.data ??
      []) as DailyLogRow[]

  const dailyLogIds =
    dailyLogs.map(
      (log) =>
        log.id
    )

  let workSessions:
    WorkSessionRow[] = []

  if (
    dailyLogIds.length > 0
  ) {
    // Same range as the daily logs above, filtered through the join rather
    // than by listing every daily-log ID in the request URL, and paged past
    // the Data API's 1000-row limit.
    const {
      data,
      error,
    } = await selectAllRows(
      (from, to) =>
        supabase
          .from(
            'work_sessions'
          )
          .select(`
            id,
            daily_log_id,
            paper_id,
            start_time,
            end_time,
            activity_labels (
              is_break
            ),
            daily_logs!inner (
              log_date
            )
          `)
          .gte(
            'daily_logs.log_date',
            dataStart
          )
          .lte(
            'daily_logs.log_date',
            dataEnd
          )
          .order('id')
          .range(
            from,
            to
          )
    )

    if (error) {
      throw new Error(
        `Could not load dashboard work sessions: ${error.message}`
      )
    }

    workSessions =
      (data ??
        []) as WorkSessionRow[]
  }

  let milestones:
    MilestoneRow[] = []

  if (
    activePaperIds.length >
    0
  ) {
    const {
      data,
      error,
    } = await supabase
      .from(
        'paper_milestones'
      )
      .select(`
        paper_id,
        title,
        target_date,
        committed_days,
        flowsavvy_added
      `)
      .in(
        'paper_id',
        activePaperIds
      )
      .eq(
        'status',
        'planned'
      )

    if (error) {
      throw new Error(
        `Could not load dashboard milestones: ${error.message}`
      )
    }

    milestones =
      (data ??
        []) as MilestoneRow[]
  }

  const sessionsByLog =
    new Map<
      string,
      TimeAnalyticsDailyLog['sessions']
    >()

  for (const session of
    workSessions) {
    const existing =
      sessionsByLog.get(
        session.daily_log_id
      ) ?? []

    existing.push({
      start_time:
        session.start_time,
      end_time:
        session.end_time,
      paper_id:
        session.paper_id,
      label_is_break:
        getIsBreak(
          session.activity_labels
        ),
    })

    sessionsByLog.set(
      session.daily_log_id,
      existing
    )
  }

  const analyticsLogs:
    TimeAnalyticsDailyLog[] =
    dailyLogs.map(
      (log) => ({
        id:
          log.id,
        log_date:
          log.log_date,
        coffee_count:
          log.coffee_count,
        sessions:
          sessionsByLog.get(
            log.id
          ) ?? [],
      })
    )

  const weekSummary =
    summarisePeriod(
      analyticsLogs,
      weekStart,
      weekEnd
    )

  const weekGrossMinutes =
    weekSummary.grossMinutes

  const weekNetMinutes =
    weekSummary.netMinutes

  const weekDailyLogs =
    dailyLogs.filter(
      (log) =>
        log.log_date >=
          weekStart &&
        log.log_date <=
          weekEnd
    )

  const weekLoggedDays =
    weekDailyLogs.length

  const weekCoffees =
    weekSummary.coffeeCount

  const highCoffeeDays =
    weekDailyLogs.filter(
      (log) =>
        log.coffee_count >
        6
    ).length

  const overdueMilestones =
    milestones
      .filter(
        (milestone) =>
          milestone.target_date !==
            null &&
          milestone.target_date <
            today
      )
      .sort(
        (a, b) =>
          (
            a.target_date ??
            ''
          ).localeCompare(
            b.target_date ??
            ''
          )
      )

  const oldestOverdueMilestone =
    overdueMilestones[0] ??
    null

  const oldestOverdueDays =
    oldestOverdueMilestone?.target_date
      ? Math.max(
          1,
          Math.round(
            (
              parseDate(
                today
              ).getTime() -
              parseDate(
                oldestOverdueMilestone.target_date
              ).getTime()
            ) /
              (
                24 *
                60 *
                60 *
                1000
              )
          )
        )
      : null

  const overduePaperIds =
    [
      ...new Set(
        overdueMilestones.map(
          (milestone) =>
            milestone.paper_id
        )
      ),
    ]

  const overduePapers =
    overduePaperIds.flatMap(
      (paperId) => {
        const paper =
          activePapers.find(
            (candidate) =>
              candidate.id ===
              paperId
          )

        return paper
          ? [paper]
          : []
      }
    )

  const workloadPresentation =
    getWorkloadPresentation(
      weekGrossMinutes
    )

  const coffeePresentation =
    getCoffeePresentation(
      highCoffeeDays
    )

  const nextMilestoneByPaper =
    new Map<
      string,
      MilestoneRow
    >()

  const sortedMilestones =
    [...milestones].sort(
      (a, b) => {
        if (
          a.target_date &&
          b.target_date
        ) {
          return a.target_date.localeCompare(
            b.target_date
          )
        }

        if (a.target_date) {
          return -1
        }

        if (b.target_date) {
          return 1
        }

        return a.title.localeCompare(
          b.title
        )
      }
    )

  for (const milestone of
    sortedMilestones) {
    if (
      !nextMilestoneByPaper.has(
        milestone.paper_id
      )
    ) {
      nextMilestoneByPaper.set(
        milestone.paper_id,
        milestone
      )
    }
  }

  const papersForAttention =
    [...activePapers]
      .sort((a, b) => {
        const aMilestone =
          nextMilestoneByPaper.get(
            a.id
          )

        const bMilestone =
          nextMilestoneByPaper.get(
            b.id
          )

        if (
          aMilestone?.target_date &&
          bMilestone?.target_date
        ) {
          const milestoneComparison =
            aMilestone.target_date.localeCompare(
              bMilestone.target_date
            )

          if (
            milestoneComparison !==
            0
          ) {
            return milestoneComparison
          }
        }

        if (
          aMilestone?.target_date
        ) {
          return -1
        }

        if (
          bMilestone?.target_date
        ) {
          return 1
        }

        const aPriority =
          PAPER_ATTENTION_STATUS_PRIORITY[
            a.status
          ]

        const bPriority =
          PAPER_ATTENTION_STATUS_PRIORITY[
            b.status
          ]

        if (
          aPriority !==
          bPriority
        ) {
          return (
            aPriority -
            bPriority
          )
        }

        return b.updated_at.localeCompare(
          a.updated_at
        )
      })
      .slice(
        0,
        10
      )

  // Same stage groups, labels and colours as the Papers page summary cards.
  const pipelineStages =
    [
      {
        label:
          'Writing / reframing',
        href:
          '/papers?status=writing-reframing',
        statuses: [
          'writing',
          'reframing',
        ],
        className:
          'border-orange-200 bg-orange-50 hover:border-orange-300 hover:bg-orange-100/70',
        labelClass:
          'text-orange-800',
        valueClass:
          'text-orange-950',
      },
      {
        label:
          'Review / revision',
        href:
          '/papers?status=review-revision',
        statuses: [
          'under-review',
          'revise-round',
        ],
        className:
          'border-yellow-200 bg-yellow-50 hover:border-yellow-300 hover:bg-yellow-100/70',
        labelClass:
          'text-yellow-800',
        valueClass:
          'text-yellow-950',
      },
      {
        label:
          'VOR typesetting',
        href:
          '/papers?status=vor-typesetting',
        statuses: [
          'vor-typesetting',
        ],
        className:
          'border-sky-200 bg-sky-50 hover:border-sky-300 hover:bg-sky-100/70',
        labelClass:
          'text-sky-800',
        valueClass:
          'text-sky-950',
      },
      {
        label:
          'Standby',
        href:
          '/papers?status=standby',
        statuses: [
          'standby',
        ],
        className:
          'border-gray-200 bg-gray-50 hover:border-gray-300 hover:bg-gray-100',
        labelClass:
          'text-gray-700',
        valueClass:
          'text-gray-900',
      },
    ].map(
      (stage) => ({
        ...stage,
        count:
          activePapers.filter(
            (paper) =>
              stage.statuses.includes(
                paper.status
              )
          ).length,
      })
    )

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <PageHeader
          title="Dashboard"
          description="A current overview of papers, working hours, planning capacity, and research priorities."
        />

        <div className="flex flex-wrap gap-2">
          <ButtonLink
            href="/hours"
            variant="secondary"
          >
            Log work
          </ButtonLink>

          <ButtonLink
            href="/planning"
            variant="primary"
          >
            Review planning
          </ButtonLink>
        </div>
      </div>

      {params.calendar_error && (
        <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {
            params.calendar_error
          }
        </div>
      )}

      {params.calendar && (
        <div className="mb-4 rounded-md border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
          {params.calendar ===
          'website-active'
            ? 'Catholic Calendar enabled on the Academic Website.'
            : params.calendar ===
                'website-inactive'
              ? 'Catholic Calendar disabled on the Academic Website.'
              : params.calendar ===
                  'stress-active'
                ? 'Calendar stress test enabled.'
                : 'Calendar stress test disabled.'}
        </div>
      )}

      <section className="mb-8">
        <div className="mb-3">
          <h2 className="font-serif text-lg font-semibold text-oxford-blue">
            Catholic calendar
          </h2>
        </div>

        <div className="rounded-lg border border-[rgba(0,33,71,0.16)] border-l-4 border-l-oxford-peach bg-[linear-gradient(135deg,rgba(0,33,71,0.045),transparent_62%)] bg-white px-4 py-3 shadow-[0_5px_16px_rgba(0,33,71,0.05)]">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0 flex-1">
              <div className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.08em] text-oxford-ash">
                {formatCatholicCalendarDate(
                  today
                )}
              </div>

              <CatholicCalendarDisplay
                items={
                  calendarDisplay.items
                }
              />


            </div>

            <div className="flex shrink-0 flex-col items-end gap-1.5">
              <div className="flex flex-wrap items-center justify-end gap-1.5">
                {access.canEdit ? (
                  <>
                    <form
                      action={
                        updateAcademicWebsiteCalendarStatus
                      }
                    >
                      <input
                        type="hidden"
                        name="catholic_calendar_active"
                        value={
                          catholicCalendarActive
                            ? 'false'
                            : 'true'
                        }
                      />

                      {params.year && (
                        <input
                          type="hidden"
                          name="year"
                          value={
                            params.year
                          }
                        />
                      )}

                      <button
                        type="submit"
                        className={
                          catholicCalendarActive
                            ? 'rounded-full border border-green-200 bg-green-50 px-2 py-0.5 text-[10px] font-medium text-green-800 transition hover:bg-green-100'
                            : 'rounded-full border border-gray-300 bg-gray-100 px-2 py-0.5 text-[10px] font-medium text-gray-700 transition hover:bg-gray-200'
                        }
                      >
                        Academic Website ·{' '}
                        {catholicCalendarActive
                          ? 'On'
                          : 'Off'}
                      </button>
                    </form>

                    <form
                      action={
                        updateCalendarStressTest
                      }
                    >
                      <input
                        type="hidden"
                        name="stress_test_active"
                        value={
                          calendarStressTestActive
                            ? 'false'
                            : 'true'
                        }
                      />

                      {params.year && (
                        <input
                          type="hidden"
                          name="year"
                          value={
                            params.year
                          }
                        />
                      )}

                      <button
                        type="submit"
                        className={
                          calendarStressTestActive
                            ? 'rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-800 transition hover:bg-amber-100'
                            : 'rounded-full border border-gray-300 bg-white px-2 py-0.5 text-[10px] font-medium text-gray-600 transition hover:bg-gray-100'
                        }
                      >
                        Stress test ·{' '}
                        {calendarStressTestActive
                          ? 'On'
                          : 'Off'}
                      </button>
                    </form>
                  </>
                ) : (
                  <>
                    <span
                      className={
                        catholicCalendarActive
                          ? 'rounded-full border border-green-200 bg-green-50 px-2 py-0.5 text-[10px] font-medium text-green-800'
                          : 'rounded-full border border-gray-300 bg-gray-100 px-2 py-0.5 text-[10px] font-medium text-gray-700'
                      }
                    >
                      Academic Website ·{' '}
                      {catholicCalendarActive
                        ? 'On'
                        : 'Off'}
                    </span>

                    <span
                      className={
                        calendarStressTestActive
                          ? 'rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-800'
                          : 'rounded-full border border-gray-300 bg-white px-2 py-0.5 text-[10px] font-medium text-gray-600'
                      }
                    >
                      Stress test ·{' '}
                      {calendarStressTestActive
                        ? 'On'
                        : 'Off'}
                    </span>
                  </>
                )}
              </div>

              <a
                href="https://catholic.bgonzalezbustamante.com"
                target="_blank"
                rel="noreferrer"
                className="text-right text-[11px] font-medium text-oxford-peach underline decoration-oxford-peach/50 underline-offset-2 hover:text-oxford-blue"
              >
                catholic.bgonzalezbustamante.com
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="mb-8">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-serif text-lg font-semibold text-oxford-blue">
              Weekly signals
            </h2>

            <p className="mt-1 text-xs text-oxford-ash">
              Monday–Sunday ·{' '}
              {formatDate(
                weekStart
              )}{' '}
              –{' '}
              {formatDate(
                weekEnd
              )}
            </p>
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          <div
            className={`rounded-lg border px-4 py-4 ${workloadPresentation.className}`}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <div
                  className={`text-xs font-medium uppercase tracking-wide ${workloadPresentation.headingClass}`}
                >
                  Gross workload
                </div>

                <div
                  className={`mt-1 font-serif text-2xl font-semibold ${workloadPresentation.valueClass}`}
                >
                  {formatDuration(
                    weekGrossMinutes
                  )}
                  <span
                    className={`ml-2 font-sans text-xs font-normal ${workloadPresentation.detailClass}`}
                  >
                    Net{' '}
                    {formatDuration(
                      weekNetMinutes
                    )}
                  </span>
                </div>
              </div>

              <span
                className={`rounded-full border border-current/20 px-2.5 py-1 text-xs font-medium ${workloadPresentation.headingClass}`}
              >
                {
                  workloadPresentation.label
                }
              </span>
            </div>

            <div
              className={`mt-2 text-xs ${workloadPresentation.detailClass}`}
            >
              Reference: 40–59h
              green · 30–39h or
              60–89h yellow ·
              below 30h or 90h+
              orange
            </div>
          </div>

          <div
            className={`rounded-lg border px-4 py-4 ${coffeePresentation.className}`}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <div
                  className={`text-xs font-medium uppercase tracking-wide ${coffeePresentation.headingClass}`}
                >
                  Coffee
                </div>

                <div
                  className={`mt-1 font-serif text-2xl font-semibold ${coffeePresentation.valueClass}`}
                >
                  {weekCoffees}{' '}
                  coffees
                </div>
              </div>

              <span
                className={`rounded-full border border-current/20 px-2.5 py-1 text-xs font-medium ${coffeePresentation.headingClass}`}
              >
                {
                  coffeePresentation.label
                }
              </span>
            </div>

            <div
              className={`mt-2 text-xs ${coffeePresentation.detailClass}`}
            >
              {weekCoffees}{' '}
              coffees ·{' '}
              {weekLoggedDays}{' '}
              logged{' '}
              {weekLoggedDays === 1
                ? 'day'
                : 'days'}{' '}
              · {highCoffeeDays}{' '}
              {highCoffeeDays === 1
                ? 'day'
                : 'days'}{' '}
              above 6
            </div>
          </div>

          <div
            className={
              overdueMilestones.length > 0
                ? 'rounded-lg border border-orange-300 bg-orange-50 px-4 py-4'
                : 'rounded-lg border border-green-200 bg-green-50 px-4 py-4'
            }
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <div
                  className={
                    overdueMilestones.length > 0
                      ? 'text-xs font-medium uppercase tracking-wide text-orange-700'
                      : 'text-xs font-medium uppercase tracking-wide text-green-800'
                  }
                >
                  Overdue milestones
                </div>

                <div
                  className={
                    overdueMilestones.length > 0
                      ? 'mt-1 font-serif text-2xl font-semibold text-orange-900'
                      : 'mt-1 font-serif text-2xl font-semibold text-green-950'
                  }
                >
                  {
                    overdueMilestones.length
                  }
                </div>
              </div>

              <span
                className={
                  overdueMilestones.length > 0
                    ? 'rounded-full border border-current/20 px-2.5 py-1 text-xs font-medium text-orange-700'
                    : 'rounded-full border border-current/20 px-2.5 py-1 text-xs font-medium text-green-800'
                }
              >
                {overdueMilestones.length >
                0
                  ? 'Needs attention'
                  : 'Clear'}
              </span>
            </div>

            {oldestOverdueMilestone &&
            oldestOverdueDays !== null ? (
              <div className="mt-2 text-xs text-orange-800">
                Oldest:{' '}
                <span className="font-medium">
                  {
                    oldestOverdueMilestone.title
                  }
                </span>
                {' · '}
                {oldestOverdueDays}{' '}
                {oldestOverdueDays === 1
                  ? 'day'
                  : 'days'}{' '}
                overdue
              </div>
            ) : (
              <div className="mt-2 text-xs text-green-800">
                No planned milestone
                is past its target
                date.
              </div>
            )}

            {overduePapers.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {overduePapers.map(
                  (paper) => (
                    <Link
                      key={paper.id}
                      href={`/papers/${paper.id}`}
                      className="rounded-full border border-orange-300 bg-white px-2 py-0.5 text-xs font-medium text-orange-900 transition hover:border-orange-400 hover:bg-orange-100"
                    >
                      {paper.short_title}
                    </Link>
                  )
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="rounded-lg border border-oxford-stone bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="text-xs font-medium uppercase tracking-wide text-oxford-ash">
              Research pipeline
            </div>

            <h2 className="mt-1 font-serif text-xl font-semibold text-oxford-blue">
              Papers requiring
              attention
            </h2>
          </div>

          <ButtonLink
            href="/papers"
            variant="secondary"
          >
            All papers
          </ButtonLink>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {pipelineStages.map(
            (stage) => (
              <Link
                key={stage.href}
                href={stage.href}
                className={`flex items-baseline justify-between gap-2 rounded-lg border px-3 py-2 transition ${stage.className}`}
              >
                <span
                  className={`text-xs font-medium uppercase tracking-wide ${stage.labelClass}`}
                >
                  {stage.label}
                </span>

                <span
                  className={`font-serif text-lg font-semibold ${stage.valueClass}`}
                >
                  {stage.count}
                </span>
              </Link>
            )
          )}
        </div>

        {papersForAttention.length ===
        0 ? (
          <p className="mt-5 text-sm text-oxford-ash">
            No active papers to
            display.
          </p>
        ) : (
          <div className="mt-5 grid gap-x-8 xl:grid-cols-2">
            {[
              papersForAttention.slice(
                0,
                5
              ),
              papersForAttention.slice(
                5,
                10
              ),
            ].map(
              (
                column,
                columnIndex
              ) => (
                <div
                  key={
                    columnIndex
                  }
                  className="divide-y divide-oxford-stone"
                >
                  {column.map(
                    (
                      paper,
                      paperIndex
                    ) => {
                      const milestone =
                        nextMilestoneByPaper.get(
                          paper.id
                        )

                      const cue =
                        milestone?.target_date
                          ? getDeadlineCue(
                              today,
                              milestone.target_date
                            )
                          : null

                      const priority =
                        columnIndex *
                          5 +
                        paperIndex +
                        1

                      return (
                        <Link
                          key={
                            paper.id
                          }
                          href={`/papers/${paper.id}`}
                          className="flex items-start gap-3 py-3 first:pt-0 last:pb-0 hover:text-oxford-blue"
                        >
                          <div className="w-5 shrink-0 pt-0.5 text-right text-xs font-medium tabular-nums text-oxford-ash">
                            {
                              priority
                            }
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="truncate font-medium text-oxford-blue">
                              {
                                paper.short_title
                              }
                            </div>

                            {milestone ? (
                              <div className="mt-1 text-xs text-oxford-ash">
                                {
                                  milestone.title
                                }
                                {' · '}
                                {formatDate(
                                  milestone.target_date
                                )}

                                {cue && (
                                  <>
                                    {' · '}
                                    <span
                                      className={
                                        cue.className
                                      }
                                    >
                                      {
                                        cue.label
                                      }
                                    </span>
                                  </>
                                )}

                                {milestone.committed_days !==
                                  null && (
                                  <>
                                    {' · '}
                                    {
                                      milestone.committed_days
                                    }
                                    d{' '}
                                    <span
                                      title={
                                        milestone.flowsavvy_added
                                          ? 'In FlowSavvy/Calendar'
                                          : 'Not yet in FlowSavvy/Calendar'
                                      }
                                      className={
                                        milestone.flowsavvy_added
                                          ? 'text-green-800'
                                          : 'text-oxford-ash'
                                      }
                                    >
                                      {milestone.flowsavvy_added
                                        ? '☑'
                                        : '☐'}
                                    </span>
                                    <span className="sr-only">
                                      {milestone.flowsavvy_added
                                        ? 'In FlowSavvy/Calendar'
                                        : 'Not yet in FlowSavvy/Calendar'}
                                    </span>
                                  </>
                                )}
                              </div>
                            ) : (
                              <div className="mt-1 text-xs text-oxford-ash">
                                No planned
                                milestone
                              </div>
                            )}
                          </div>

                          <div className="shrink-0">
                            <StatusBadge
                              status={
                                paper.status
                              }
                            />

                            {paper.status ===
                              'revise-round' &&
                              paper.revision_round && (
                                <div className="mt-1 text-right text-xs text-oxford-ash">
                                  Round{' '}
                                  {
                                    paper.revision_round
                                  }
                                </div>
                              )}
                          </div>
                        </Link>
                      )
                    }
                  )}
                </div>
              )
            )}
          </div>
        )}
      </section>

      <CrossModuleAnalyticsSection
        year={
          analyticsYear
        }
      />
    </div>
  )
}
