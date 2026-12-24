// Date fields: empty is allowed, slips are reported.
import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  isValidDate,
  readOptionalDate,
} from '../../lib/validation/date.ts'

function read(value) {
  const formData = new FormData()

  if (value !== undefined) {
    formData.set('target_date', value)
  }

  return readOptionalDate(formData, 'target_date', 'Target date')
}

test('real dates from 1900 to 2100 are accepted', () => {
  for (const value of ['1900-01-01', '2026-12-24', '2028-02-29', '2100-12-31']) {
    assert.equal(isValidDate(value), true, value)
  }
})

test('typing slips and impossible days are refused', () => {
  for (const value of ['0026-12-24', '1899-12-31', '2101-01-01', '2026-02-29', '2026-04-31', '2026-13-01', '24-12-2026', '2026-1-1', '']) {
    assert.equal(isValidDate(value), false, value)
  }
})

test('an empty field is null and a wrong one is an error, never dropped', () => {
  assert.deepEqual(read(undefined), { date: null })
  assert.deepEqual(read('  '), { date: null })
  assert.deepEqual(read('2026-12-24'), { date: '2026-12-24' })
  assert.deepEqual(read('0026-12-24'), {
    error: 'Target date must be a real date between 1900 and 2100.',
  })
})
