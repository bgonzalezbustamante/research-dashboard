// Hours calendar limits and totals. Dates are plain calendar days, so clock
// changes and the server's time zone must not move them.
import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  formatDuration,
  getDurationMinutes,
  getPeriodBounds,
  getWeekEnd,
  getWeekStart,
  summariseMonths,
  summarisePeriod,
} from '../../lib/hours/analytics.ts'

function session(startTime, endTime, overrides = {}) {
  return {
    start_time: startTime,
    end_time: endTime,
    paper_id: null,
    label_is_break: false,
    ...overrides,
  }
}

function log(logDate, sessions, coffeeCount = 0) {
  return {
    id: logDate,
    log_date: logDate,
    coffee_count: coffeeCount,
    sessions,
  }
}

test('weeks run from Monday to Sunday, across years and clock changes', () => {
  assert.equal(getWeekStart('2026-12-21'), '2026-12-21')
  assert.equal(getWeekStart('2026-12-27'), '2026-12-21')
  assert.equal(getWeekStart('2027-01-01'), '2026-12-28')
  assert.equal(getWeekEnd('2026-12-31'), '2027-01-03')
  // Europe/Amsterdam clocks change on 29 March and 25 October 2026.
  assert.equal(getWeekStart('2026-03-29'), '2026-03-23')
  assert.equal(getWeekEnd('2026-10-19'), '2026-10-25')
})

test('periods cover the whole day, week, month or year', () => {
  assert.deepEqual(getPeriodBounds('2028-02-10', 'day'), { start: '2028-02-10', end: '2028-02-10' })
  assert.deepEqual(getPeriodBounds('2028-02-10', 'week'), { start: '2028-02-07', end: '2028-02-13' })
  assert.deepEqual(getPeriodBounds('2028-02-10', 'month'), { start: '2028-02-01', end: '2028-02-29' })
  assert.deepEqual(getPeriodBounds('2028-02-10', 'year'), { start: '2028-01-01', end: '2028-12-31' })
})

test('durations are never negative and read naturally', () => {
  assert.equal(getDurationMinutes('09:00:00', '10:30:00'), 90)
  assert.equal(getDurationMinutes('10:00', '09:00'), 0)
  assert.equal(formatDuration(0), '0h')
  assert.equal(formatDuration(45), '45m')
  assert.equal(formatDuration(60), '1h')
  assert.equal(formatDuration(135), '2h 15m')
})

test('a period adds up work, breaks, Papers and coffees within its limits', () => {
  const logs = [
    log('2026-12-20', [session('09:00', '17:00')], 9),
    log('2026-12-21', [
      session('09:00', '11:00', { paper_id: 'paper' }),
      session('11:00', '11:30', { label_is_break: true }),
      session('11:30', '12:30'),
    ], 3),
    log('2026-12-22', [], 1),
    log('2026-12-28', [session('09:00', '17:00')], 9),
  ]

  assert.deepEqual(summarisePeriod(logs, '2026-12-21', '2026-12-27'), {
    grossMinutes: 210,
    breakMinutes: 30,
    netMinutes: 180,
    paperMinutes: 120,
    unassignedMinutes: 60,
    coffeeCount: 4,
    workingDays: 1,
  })
})

test('monthly totals keep the first and last day in their own month', () => {
  const months = summariseMonths([
    log('2026-01-31', [session('09:00', '10:00')]),
    log('2026-02-01', [session('09:00', '11:00')]),
    log('2026-02-28', [session('09:00', '12:00')]),
  ], 2026)

  assert.equal(months.length, 12)
  assert.equal(months[0].netMinutes, 60)
  assert.equal(months[1].netMinutes, 300)
  assert.equal(months[2].netMinutes, 0)
})
