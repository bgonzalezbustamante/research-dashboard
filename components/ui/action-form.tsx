'use client'

import { unstable_rethrow } from 'next/navigation'
import {
  startTransition,
  useActionState,
  type FormHTMLAttributes,
  type SubmitEvent,
} from 'react'

import type { FormResult } from '@/lib/validation/form-result'

type ActionFormProps = Omit<
  FormHTMLAttributes<HTMLFormElement>,
  'action' | 'onSubmit'
> & {
  action: (
    formData: FormData
  ) => Promise<FormResult>
}

const noAnswerMessage =
  'The save could not be confirmed. Check your connection, and whether it was saved, before you try again.'

// A form that keeps what was typed when a save is refused or the connection
// drops, and shows the reason next to its button. Redirecting with an error
// instead would rebuild the page and empty every field.
export default function ActionForm({
  action,
  children,
  ...props
}: ActionFormProps) {
  const [error, dispatch, pending] =
    useActionState(
      async (
        _previous: string | null,
        formData: FormData
      ) => {
        try {
          const result =
            await action(formData)

          return result?.error ??
            null
        } catch (cause) {
          // A successful save redirects by throwing.
          unstable_rethrow(cause)
          console.error(cause)

          return noAnswerMessage
        }
      },
      null
    )

  // React empties a form after its action runs, so the action is started here
  // instead. The action prop still covers a submit before the page is ready.
  function submit(
    event: SubmitEvent<HTMLFormElement>
  ) {
    event.preventDefault()

    const formData =
      new FormData(
        event.currentTarget
      )

    startTransition(() =>
      dispatch(formData)
    )
  }

  return (
    <form
      {...props}
      action={
        action as (
          formData: FormData
        ) => Promise<void>
      }
      onSubmit={submit}
    >
      {children}

      {error && !pending && (
        <div
          role="alert"
          className="mt-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {error}
        </div>
      )}
    </form>
  )
}
