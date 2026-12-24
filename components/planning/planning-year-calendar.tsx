'use client'

import Link from 'next/link'
import { useState } from 'react'

import { getPlanningLoadPresentation } from '@/lib/planning/load-presentation'

const WEEKDAYS = [
  'M',
  'T',
  'W',
  'T',
  'F',
  'S',
  'S',
] as const

type PlanningYearCalendarProps = {
  year: number
  selectedPeriodStart: string
  periodLoads: Record<
    string,
    number
  >
}

function monthName(
  year: number,
  month: number
) {
  return new Intl.DateTimeFormat(
    'en-GB',
    {
      timeZone: 'UTC',
      month: 'long',
    }
  ).format(
    new Date(
      Date.UTC(
        year,
        month - 1,
        1
      )
    )
  )
}

function daysInMonth(
  year: number,
  month: number
) {
  return new Date(
    Date.UTC(
      year,
      month,
      0
    )
  ).getUTCDate()
}

function mondayIndex(
  year: number,
  month: number
) {
  const sundayBased =
    new Date(
      Date.UTC(
        year,
        month - 1,
        1
      )
    ).getUTCDay()

  return (
    sundayBased + 6
  ) % 7
}

function periodStartForDay(
  year: number,
  month: number,
  day: number
) {
  const monthText =
    String(month).padStart(
      2,
      '0'
    )

  return `${year}-${monthText}-${day <= 15 ? '01' : '16'}`
}

function periodLabel(
  year: number,
  month: number,
  day: number
) {
  const end =
    day <= 15
      ? 15
      : daysInMonth(
          year,
          month
        )

  return `${day <= 15 ? 1 : 16}–${end} ${monthName(
    year,
    month
  )} ${year}`
}

export default function PlanningYearCalendar({
  year,
  selectedPeriodStart,
  periodLoads,
}: PlanningYearCalendarProps) {
  const [
    hoveredPeriod,
    setHoveredPeriod,
  ] = useState<
    string | null
  >(null)

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        {Array.from(
        {
          length: 12,
        },
        (
          _,
          monthIndex
        ) => {
          const month =
            monthIndex + 1
          const firstOffset =
            mondayIndex(
              year,
              month
            )
          const totalDays =
            daysInMonth(
              year,
              month
            )

          const cells: (
            | number
            | null
          )[] = [
            ...Array.from(
              {
                length:
                  firstOffset,
              },
              () => null
            ),
            ...Array.from(
              {
                length:
                  totalDays,
              },
              (
                __,
                index
              ) =>
                index + 1
            ),
          ]

          while (
            cells.length <
            42
          ) {
            cells.push(
              null
            )
          }

          return (
            <section
              key={month}
              className="rounded-lg border border-oxford-stone bg-white p-3"
              onMouseLeave={() =>
                setHoveredPeriod(
                  null
                )
              }
            >
              <h4 className="font-serif text-base font-semibold text-oxford-blue">
                {monthName(
                  year,
                  month
                )}
              </h4>

              <div className="mt-3 grid grid-cols-7 gap-0.5 text-center text-[10px] font-medium uppercase tracking-wide text-oxford-ash">
                {WEEKDAYS.map(
                  (
                    weekday,
                    index
                  ) => (
                    <span
                      key={
                        weekday +
                        index
                      }
                    >
                      {weekday}
                    </span>
                  )
                )}
              </div>

              <div className="mt-1 grid grid-cols-7 gap-0.5">
                {cells.map(
                  (
                    day,
                    index
                  ) => {
                    if (
                      day ===
                      null
                    ) {
                      return (
                        <span
                          key={
                            `blank-${index}`
                          }
                          aria-hidden="true"
                          className="aspect-square"
                        />
                      )
                    }

                    const period =
                      periodStartForDay(
                        year,
                        month,
                        day
                      )
                    const selected =
                      period ===
                      selectedPeriodStart
                    const hovered =
                      period ===
                      hoveredPeriod
                    const totalDays =
                      periodLoads[
                        period
                      ] ?? 0
                    const load =
                      getPlanningLoadPresentation(
                        totalDays
                      )
                    const loadText =
                      `${load.label}, ${totalDays} ${
                        totalDays === 1
                          ? 'day'
                          : 'days'
                      }`

                    return (
                      <Link
                        key={
                          day
                        }
                        href={`/planning?period=${period}#allocations`}
                        title={`Open ${periodLabel(
                          year,
                          month,
                          day
                        )}: ${loadText}`}
                        aria-label={`${day} ${monthName(
                          year,
                          month
                        )} ${year}; open Planning period ${periodLabel(
                          year,
                          month,
                          day
                        )}, ${loadText}`}
                        onMouseEnter={() =>
                          setHoveredPeriod(
                            period
                          )
                        }
                        onFocus={() =>
                          setHoveredPeriod(
                            period
                          )
                        }
                        onBlur={() =>
                          setHoveredPeriod(
                            null
                          )
                        }
                        className={
                          'flex aspect-square items-center justify-center rounded text-xs transition focus:outline-none focus:ring-2 focus:ring-oxford-blue focus:ring-offset-1 ' +
                          (
                            totalDays === 0
                              ? 'bg-gray-100 text-gray-600'
                              : load.calendar
                          ) +
                          (
                            selected
                              ? ' font-semibold ring-2 ring-inset ring-oxford-blue'
                              : hovered
                                ? ' font-medium ring-1 ring-inset ring-oxford-blue'
                                : ' hover:ring-1 hover:ring-inset hover:ring-oxford-stone'
                          )
                        }
                      >
                        {day}
                      </Link>
                    )
                  }
                )}
              </div>
            </section>
          )
        }
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-oxford-stone pt-3 text-xs text-oxford-ash">
        <span className="font-medium text-oxford-charcoal">
          Period load
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm border border-gray-200 bg-gray-100" />
          Open · 0d
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-green-100" />
          Light · 1–5d
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-yellow-100" />
          Moderate · 6–10d
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-orange-100" />
          Full · 11–15d
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-orange-200" />
          Overcommitted · 16+d
        </span>
      </div>
    </>
  )
}
