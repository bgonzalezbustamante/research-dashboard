// Planned days as reported in the yearly and "Planned vs actual" figures.
// Unlike the load of a period, which only looks at work still to be done,
// these figures keep the days of completed milestones, in the half-month of
// their target date.

export type MilestonePlan = {
  paper_id: string
  target_date: string
  committed_days: number
}

export type LegacyPaperPlan = {
  paper_id: string | null
  period_start: string
  committed_days: number
}

export type ResearchPlan =
  LegacyPaperPlan

function getPeriodStart(
  date: string
) {
  return `${date.slice(0, 8)}${
    Number(date.slice(8, 10)) <= 15
      ? '01'
      : '16'
  }`
}

// One row per Paper and half-month. A legacy manual allocation counts only
// where the same Paper has no milestone in that half-month.
export function combineResearchPlans(
  milestones: MilestonePlan[],
  legacy: LegacyPaperPlan[]
): ResearchPlan[] {
  const plans =
    new Map<string, ResearchPlan>()

  for (const milestone of
    milestones) {
    const periodStart =
      getPeriodStart(
        milestone.target_date
      )

    const key =
      `${periodStart}:${milestone.paper_id}`

    const existing =
      plans.get(key)

    if (existing) {
      existing.committed_days +=
        milestone.committed_days
      continue
    }

    plans.set(key, {
      paper_id:
        milestone.paper_id,
      period_start:
        periodStart,
      committed_days:
        milestone.committed_days,
    })
  }

  const remaining =
    legacy.filter(
      (allocation) =>
        !allocation.paper_id ||
        !plans.has(
          `${allocation.period_start}:${allocation.paper_id}`
        )
    )

  return [
    ...plans.values(),
    ...remaining.map(
      ({
        paper_id,
        period_start,
        committed_days,
      }) => ({
        paper_id,
        period_start,
        committed_days,
      })
    ),
  ]
}

export function sumPlannedDays(
  plans: {
    committed_days: number
  }[]
) {
  return plans.reduce(
    (total, plan) =>
      total +
      plan.committed_days,
    0
  )
}
