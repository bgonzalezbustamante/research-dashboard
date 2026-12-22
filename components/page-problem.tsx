import type { ReactNode } from 'react'

type PageProblemProps = {
  title: string
  message: string
  reference?: string
  children: ReactNode
}

// Shared panel for the error and not-found pages. It never shows the
// technical message, only the reference that matches the server log.
export default function PageProblem({
  title,
  message,
  reference,
  children,
}: PageProblemProps) {
  return (
    <section className="mx-auto max-w-xl rounded-lg border border-oxford-stone bg-white p-8 shadow-sm">
      <h1 className="font-serif text-3xl font-semibold text-oxford-blue">
        {title}
      </h1>

      <p className="mt-3 text-sm leading-6 text-oxford-ash">
        {message}
      </p>

      {reference && (
        <p className="mt-3 text-xs text-oxford-ash">
          Reference:{' '}
          <code>
            {reference}
          </code>
        </p>
      )}

      <div className="mt-6 flex flex-wrap gap-3">
        {children}
      </div>
    </section>
  )
}
