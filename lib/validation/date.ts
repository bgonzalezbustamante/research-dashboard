// Shared rules for date fields. The range catches typing slips: a browser
// sends a year typed as 26 as "0026".

export const dateInputLimits = {
  min: '1900-01-01',
  max: '2100-12-31',
} as const

export function isValidDate(
  value: string
) {
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(
      value
    ) ||
    value < dateInputLimits.min ||
    value > dateInputLimits.max
  ) {
    return false
  }

  const [year, month, day] =
    value
      .split('-')
      .map(Number)

  const date =
    new Date(
      Date.UTC(
        year,
        month - 1,
        day
      )
    )

  return (
    date.getUTCMonth() ===
      month - 1 &&
    date.getUTCDate() === day
  )
}

type OptionalDateResult =
  | {
      date: string | null
      error?: never
    }
  | {
      date?: never
      error: string
    }

// An empty field is null. Anything else must be a real date: a wrong one is
// reported instead of being dropped or replaced by today.
export function readOptionalDate(
  formData: FormData,
  name: string,
  label: string
): OptionalDateResult {
  const raw =
    formData.get(name)

  const value =
    typeof raw === 'string'
      ? raw.trim()
      : ''

  if (!value) {
    return { date: null }
  }

  if (!isValidDate(value)) {
    return {
      error: `${label} must be a real date between 1900 and 2100.`,
    }
  }

  return { date: value }
}
