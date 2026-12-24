// Half-month Planning maths: source-backed commitments, milestones and overlaps.
import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  aggregateMilestonesByPaperAndPeriod,
  getPlanningPeriodEnd,
  getPlanningPeriodStartForDate,
  getPlanningPeriodStartsForYear,
} from '../../lib/planning/milestone-planning.ts'
import {
  deriveSourceBackedPlanning,
  findPlanningOverlaps,
} from '../../lib/planning/source-backed-planning.ts'

function derive(year, sources) {
  return deriveSourceBackedPlanning({
    year,
    conferences: [],
    teaching: [],
    blockedEvents: [],
    states: [],
    ...sources,
  })
}

function blockedEvent(startDate, endDate, overrides = {}) {
  return {
    id: 'event',
    event_type: 'winter_holiday',
    start_date: startDate,
    end_date: endDate,
    notes: null,
    ...overrides,
  }
}

function conference(id, overrides = {}) {
  return {
    id,
    event_name: 'Annual Conference',
    event_short_name: 'AC 2026',
    start_date: '2026-05-04',
    end_date: '2026-05-06',
    personal_attendance: true,
    involves_trip: false,
    ...overrides,
  }
}

function milestone(id, overrides = {}) {
  return {
    id,
    paper_id: 'paper-1',
    title: 'Draft',
    target_date: '2026-03-10',
    committed_days: 5,
    flowsavvy_added: false,
    flowsavvy_added_at: null,
    paper_short_title: 'Paper',
    paper_title: 'A paper',
    paper_archived: false,
    ...overrides,
  }
}

const daysByPeriod = (allocations) =>
  Object.fromEntries(
    allocations.map((allocation) => [
      allocation.period_start,
      allocation.committed_days,
    ])
  )

test('half-months end on the 15th or on the last day of the month', () => {
  assert.equal(getPlanningPeriodStartForDate('2026-03-15'), '2026-03-01')
  assert.equal(getPlanningPeriodStartForDate('2026-03-16'), '2026-03-16')
  assert.equal(getPlanningPeriodEnd('2026-03-01'), '2026-03-15')
  assert.equal(getPlanningPeriodEnd('2026-03-16'), '2026-03-31')
  assert.equal(getPlanningPeriodEnd('2026-02-16'), '2026-02-28')
  assert.equal(getPlanningPeriodEnd('2028-02-16'), '2028-02-29')
  assert.equal(getPlanningPeriodEnd('2026-12-16'), '2026-12-31')

  const starts = getPlanningPeriodStartsForYear(2026)
  assert.equal(starts.length, 24)
  assert.equal(starts[0], '2026-01-01')
  assert.equal(starts.at(-1), '2026-12-16')
})

test('a dated event splits across half-months without losing days', () => {
  const allocations = derive(2026, {
    blockedEvents: [blockedEvent('2026-03-12', '2026-04-02')],
  })

  assert.deepEqual(daysByPeriod(allocations), {
    '2026-03-01': 4,
    '2026-03-16': 16,
    '2026-04-01': 2,
  })
})

test('an event over new year is divided between the two years', () => {
  const blockedEvents = [blockedEvent('2026-12-24', '2027-01-03')]

  assert.deepEqual(daysByPeriod(derive(2026, { blockedEvents })), {
    '2026-12-16': 8,
  })
  assert.deepEqual(daysByPeriod(derive(2027, { blockedEvents })), {
    '2027-01-01': 3,
  })
})

test('a leap day counts, and every range adds up to its length', () => {
  assert.deepEqual(
    daysByPeriod(
      derive(2028, {
        blockedEvents: [blockedEvent('2028-02-28', '2028-03-01')],
      })
    ),
    { '2028-02-16': 2, '2028-03-01': 1 }
  )

  for (let length = 1; length <= 60; length += 1) {
    const end = new Date(Date.UTC(2026, 1, 3) + (length - 1) * 86400000)
      .toISOString()
      .slice(0, 10)
    const total = derive(2026, {
      blockedEvents: [blockedEvent('2026-02-03', end)],
    }).reduce((sum, allocation) => sum + allocation.committed_days, 0)

    assert.equal(total, length)
  }
})

test('several presentations at one conference count once', () => {
  const [allocation, ...others] = derive(2026, {
    conferences: [conference('b'), conference('a')],
  })

  assert.equal(others.length, 0)
  assert.equal(allocation.committed_days, 3)
  assert.deepEqual(allocation.source_ids, ['a', 'b'])
})

test('a trip adds the day before and after, and only attended events count', () => {
  const [trip] = derive(2026, {
    conferences: [conference('a', { involves_trip: true })],
  })

  assert.equal(trip.committed_days, 5)
  assert.equal(trip.range_start, '2026-05-03')
  assert.equal(trip.range_end, '2026-05-07')

  assert.deepEqual(
    derive(2026, {
      conferences: [conference('a', { personal_attendance: false })],
    }),
    []
  )
})

test('teaching takes two weeks of each active half-month within its years', () => {
  const teaching = [{
    id: 'course',
    name: 'Course',
    start_year: 2025,
    end_year: 2026,
    is_current: false,
    planning_months: [2],
    committed_days_per_week: 2,
  }]

  assert.deepEqual(daysByPeriod(derive(2026, { teaching })), {
    '2026-02-01': 4,
    '2026-02-16': 4,
  })
  assert.deepEqual(derive(2024, { teaching }), [])
  assert.deepEqual(derive(2027, { teaching }), [])
})

test('a source card is ticked only when every record behind it is', () => {
  const state = (id) => ({
    source_type: 'conference',
    source_id: id,
    period_start: '2026-05-01',
    flowsavvy_added: true,
    flowsavvy_added_at: '2026-04-01T10:00:00+00:00',
  })
  const conferences = [conference('a'), conference('b')]

  const [partly] = derive(2026, { conferences, states: [state('a')] })

  assert.equal(partly.flowsavvy_added, false)
  assert.equal(partly.flowsavvy_count, 0)
  assert.equal(partly.flowsavvy_total, 1)

  const [added] = derive(2026, {
    conferences,
    states: [state('a'), state('b')],
  })

  assert.equal(added.flowsavvy_added, true)
  assert.equal(added.flowsavvy_count, added.flowsavvy_total)
})

test('milestones of one Paper add up per half-month and can be partly added', () => {
  const allocations = aggregateMilestonesByPaperAndPeriod([
    milestone('one', { flowsavvy_added: true, flowsavvy_added_at: '2026-03-01T09:00:00+00:00' }),
    milestone('two', { target_date: '2026-03-15', committed_days: 7 }),
    milestone('three', { target_date: '2026-03-16', committed_days: 1 }),
    milestone('four', { paper_id: 'paper-2' }),
  ])

  assert.equal(allocations.length, 3)

  const first = allocations.find(
    (allocation) =>
      allocation.period_start === '2026-03-01' &&
      allocation.paper_id === 'paper-1'
  )

  assert.equal(first.committed_days, 12)
  assert.equal(first.flowsavvy_count, 1)
  assert.equal(first.flowsavvy_total, 2)
  assert.equal(first.flowsavvy_added, false)
})

test('overlaps list only days shared by different commitments', () => {
  const allocations = derive(2026, {
    conferences: [conference('a'), conference('b')],
    blockedEvents: [blockedEvent('2026-05-06', '2026-05-08')],
  })

  assert.deepEqual(
    findPlanningOverlaps(allocations, '2026-05-01').map((overlap) => overlap.date),
    ['2026-05-06']
  )
  assert.deepEqual(findPlanningOverlaps(allocations, '2026-06-01'), [])
})
