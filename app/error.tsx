'use client'

import ErrorProblem, {
  type ErrorPageProps,
} from '@/components/error-problem'

// Public pages, and failures in the signed-in layout itself.
export default function AppError(
  props: ErrorPageProps
) {
  return (
    <main className="min-h-screen bg-oxford-off-white px-6 py-16 text-oxford-charcoal">
      <ErrorProblem {...props} />
    </main>
  )
}
