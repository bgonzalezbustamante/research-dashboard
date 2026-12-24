// Order of Papers requiring attention: the earliest target date of the next
// milestone, then the status, then the most recent update.

export type PaperForAttention = {
  status: string
  updated_at: string
  next_target_date: string | null
}

const statusPriority: Record<
  string,
  number
> = {
  'revise-round': 0,
  reframing: 1,
  writing: 2,
  'vor-typesetting': 3,
  'under-review': 4,
}

const lowestPriority = 5

export function compareForAttention(
  a: PaperForAttention,
  b: PaperForAttention
) {
  if (
    a.next_target_date !==
    b.next_target_date
  ) {
    if (!a.next_target_date) {
      return 1
    }

    if (!b.next_target_date) {
      return -1
    }

    return a.next_target_date.localeCompare(
      b.next_target_date
    )
  }

  const statusComparison =
    (statusPriority[a.status] ??
      lowestPriority) -
    (statusPriority[b.status] ??
      lowestPriority)

  return statusComparison !== 0
    ? statusComparison
    : b.updated_at.localeCompare(
        a.updated_at
      )
}
