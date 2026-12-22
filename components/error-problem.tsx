'use client'

import { useEffect } from 'react'

import PageProblem from '@/components/page-problem'
import Button from '@/components/ui/button'
import ButtonLink from '@/components/ui/button-link'

export type ErrorPageProps = {
  error: unknown
  retry: () => void
}

function getErrorReference(
  error: unknown
) {
  if (
    error instanceof Error &&
    'digest' in error &&
    typeof error.digest ===
      'string'
  ) {
    return error.digest
  }

  return undefined
}

export default function ErrorProblem({
  error,
  retry,
}: ErrorPageProps) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <PageProblem
      title="This page could not be loaded"
      message="Something went wrong while loading it. Your saved data is not affected. Try again, and if it keeps happening, note the reference below."
      reference={getErrorReference(
        error
      )}
    >
      <Button
        onClick={() => retry()}
      >
        Try again
      </Button>

      <ButtonLink
        href="/"
        variant="secondary"
      >
        Go to the start page
      </ButtonLink>
    </PageProblem>
  )
}
