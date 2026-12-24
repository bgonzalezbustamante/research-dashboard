// Yearly planned days: what counts as research and as blocked time.
import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  combineResearchPlans,
  sumPlannedDays,
} from '../../lib/planning/planned-days.ts'
import { deriveSourceBackedPlanning } from '../../lib/planning/source-backed-planning.ts'

const milestone = (paperId, targetDate, days) => ({
  paper_id: paperId,
  target_date: targetDate,
  committed_days: days,
})

const legacy = (paperId, periodStart, days) => ({
  paper_id: paperId,
  period_start: periodStart,
  committed_days: days,
})

test('milestones of one Paper add up in the half-month of their target date', () => {
  assert.deepEqual(
    combineResearchPlans(
      [
        milestone('a', '2026-11-02', 3),
        milestone('a', '2026-11-15', 4),
        milestone('a', '2026-11-16', 2),
        milestone('b', '2026-11-30', 1),
      ],
      []
    ),
    [
      legacy('a', '2026-11-01', 7),
      legacy('a', '2026-11-16', 2),
      legacy('b', '2026-11-16', 1),
    ]
  )
})

test('a legacy allocation counts only where that Paper has no milestone', () => {
  const plans = combineResearchPlans(
    [milestone('a', '2026-11-10', 3)],
    [
      legacy('a', '2026-11-01', 10),
      legacy('a', '2026-11-16', 5),
      legacy('b', '2026-11-01', 5),
      legacy(null, '2026-11-01', 1),
    ]
  )

  assert.equal(sumPlannedDays(plans), 3 + 5 + 5 + 1)
})

test('blocked days add conferences, Teaching and dated events within the year', () => {
  const derived = deriveSourceBackedPlanning({
    year: 2026,
    conferences: [{
      id: 'conference',
      event_name: 'Annual Conference',
      event_short_name: 'AC 2026',
      start_date: '2026-05-04',
      end_date: '2026-05-06',
      personal_attendance: true,
      involves_trip: true,
    }],
    teaching: [{
      id: 'course',
      name: 'Course',
      start_year: 2026,
      end_year: null,
      is_current: true,
      planning_months: [2],
      committed_days_per_week: 2,
    }],
    blockedEvents: [{
      id: 'event',
      event_type: 'winter_holiday',
      start_date: '2026-12-19',
      end_date: '2027-01-03',
      notes: null,
    }],
    states: [],
  })

  assert.equal(sumPlannedDays(derived), 5 + 8 + 13)
  assert.equal(sumPlannedDays([]), 0)
})
