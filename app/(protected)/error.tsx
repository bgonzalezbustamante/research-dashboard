'use client'

import ErrorProblem, {
  type ErrorPageProps,
} from '@/components/error-problem'

// Renders inside the signed-in layout, so the menu stays available.
export default function ProtectedError(
  props: ErrorPageProps
) {
  return <ErrorProblem {...props} />
}
