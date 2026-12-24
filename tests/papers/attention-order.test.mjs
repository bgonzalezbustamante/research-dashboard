// Papers requiring attention: next milestone, then status, then last update.
import assert from 'node:assert/strict'
import { test } from 'node:test'

import { compareForAttention } from '../../lib/papers/attention-order.ts'

const paper = (id, overrides = {}) => ({
  id,
  status: 'writing',
  updated_at: '2026-12-01T10:00:00+00:00',
  next_target_date: null,
  ...overrides,
})

const order = (papers) =>
  [...papers].sort(compareForAttention).map(({ id }) => id)

test('the earliest target date comes first and undated papers last', () => {
  assert.deepEqual(
    order([
      paper('undated', { status: 'revise-round' }),
      paper('later', { next_target_date: '2027-02-01' }),
      paper('sooner', { next_target_date: '2027-01-10' }),
    ]),
    ['sooner', 'later', 'undated']
  )
})

test('papers sharing a date, or without one, follow status and then last update', () => {
  for (const next_target_date of ['2027-01-10', null]) {
    const papers = [
      paper('published', { status: 'published', next_target_date }),
      paper('older', { next_target_date }),
      paper('newer', { next_target_date, updated_at: '2026-12-20T10:00:00+00:00' }),
      paper('review', { status: 'under-review', next_target_date }),
      paper('revise', { status: 'revise-round', next_target_date }),
    ]
    const expected = ['revise', 'newer', 'older', 'review', 'published']

    assert.deepEqual(order(papers), expected)
    assert.deepEqual(order(papers.reverse()), expected)
  }
})
