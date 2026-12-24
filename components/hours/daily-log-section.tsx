import {
  saveDailyLog,
} from '@/app/(protected)/hours/actions'

import Button from '@/components/ui/button'
import Card from '@/components/ui/card'

type DailyLog = {
  id: string
  coffee_count: number
} | null

type DailyLogSectionProps = {
  date: string
  period: string
  log: DailyLog
  error?: string
}

const inputClass =
  'w-full rounded-md border border-oxford-stone bg-white px-3 py-2 text-sm text-oxford-charcoal outline-none transition focus:border-oxford-blue focus:ring-1 focus:ring-oxford-blue'

const labelClass =
  'mb-1 block text-sm font-medium text-oxford-charcoal'

function formatDate(
  value: string
) {
  const [
    year,
    month,
    day,
  ] = value
    .split('-')
    .map(Number)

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
    new Date(
      Date.UTC(
        year,
        month - 1,
        day
      )
    )
  )
}

export default function DailyLogSection({
  date,
  period,
  log,
  error,
}: DailyLogSectionProps) {
  return (
    <section
      id="daily-log"
      className="h-full scroll-mt-6"
    >
      {error && (
        <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      <Card className="h-full">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="text-xs font-medium uppercase tracking-wide text-oxford-ash">
              Daily log
            </div>

            <h2 className="mt-1 font-serif text-xl font-semibold text-oxford-blue">
              Daily context
            </h2>

            <p className="mt-1 text-sm leading-6 text-oxford-ash">
              Record coffee for{' '}
              {formatDate(
                date
              )}. Work location is
              recorded separately
              for each session.
            </p>
          </div>

          <span
            className={
              log
                ? 'inline-flex w-fit rounded-full border border-green-200 bg-green-50 px-2.5 py-1 text-xs font-medium text-green-800'
                : 'inline-flex w-fit rounded-full border border-oxford-stone bg-oxford-shell px-2.5 py-1 text-xs font-medium text-oxford-ash'
            }
          >
            {log
              ? 'Saved'
              : 'Not saved'}
          </span>
        </div>

        <div className="mt-5 max-w-xs rounded-lg border border-oxford-stone bg-oxford-shell px-4 py-3">
          <div className="text-xs font-medium uppercase tracking-wide text-oxford-ash">
            Coffees recorded
          </div>

          <div className="mt-1 font-serif text-xl font-semibold text-oxford-blue">
            {log
              ? log.coffee_count
              : '—'}
          </div>
        </div>

        <form
          action={saveDailyLog}
          className="mt-5"
        >
          <input
            type="hidden"
            name="log_date"
            value={date}
          />

          <input
            type="hidden"
            name="period"
            value={period}
          />

          <div className="max-w-xs">
            <label
              htmlFor="coffee-count"
              className={labelClass}
            >
              Coffees
            </label>

            <input
              key={`${date}-${log?.id ?? 'new'}`}
              id="coffee-count"
              name="coffee_count"
              type="number"
              min="0"
              step="1"
              required
              defaultValue={
                log?.coffee_count ??
                0
              }
              className={inputClass}
            />

            <p className="mt-1 text-xs text-oxford-ash">
              Total coffees consumed
              during the day.
            </p>
          </div>

          <div className="mt-5">
            <Button
              type="submit"
              variant="primary"
            >
              {log
                ? 'Save changes'
                : 'Create daily log'}
            </Button>
          </div>
        </form>
      </Card>
    </section>
  )
}
