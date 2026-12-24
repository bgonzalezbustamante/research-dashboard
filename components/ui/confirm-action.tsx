import type { ReactNode } from 'react'

import Button from '@/components/ui/button'

type ConfirmActionProps = {
  action: (
    formData: FormData
  ) => void | Promise<void>
  label: string
  description: string
  confirmLabel?: string
  className?: string
  websiteEditable?: boolean
  children: ReactNode
}

// Actions that cannot be undone take two steps: the first click opens the
// confirmation, the second one submits. Children are the form's fields.
export default function ConfirmAction({
  action,
  label,
  description,
  confirmLabel = 'Confirm delete',
  className = '',
  websiteEditable = false,
  children,
}: ConfirmActionProps) {
  return (
    <details className={className}>
      <summary className="cursor-pointer text-sm font-medium text-red-700 hover:underline">
        {label}
      </summary>

      <div className="mt-3 rounded-md border border-red-200 bg-red-50 p-3">
        <p className="text-xs leading-5 text-red-800">
          {description}
        </p>

        <form
          action={action}
          data-website-editable={
            websiteEditable
              ? 'true'
              : undefined
          }
          className="mt-3 space-y-3"
        >
          {children}

          <Button
            type="submit"
            variant="danger"
          >
            {confirmLabel}
          </Button>
        </form>
      </div>
    </details>
  )
}
