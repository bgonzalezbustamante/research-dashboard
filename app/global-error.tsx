'use client'

import ErrorProblem, {
  type ErrorPageProps,
} from '@/components/error-problem'

import './globals.css'

// Replaces the root layout when it fails, so it brings its own document.
export default function GlobalError(
  props: ErrorPageProps
) {
  return (
    <html lang="en">
      <body className="antialiased">
        <title>
          Research Dashboard
        </title>

        <main className="min-h-screen bg-oxford-off-white px-6 py-16 text-oxford-charcoal">
          <ErrorProblem {...props} />
        </main>
      </body>
    </html>
  )
}
