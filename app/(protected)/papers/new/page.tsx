import PageHeader from '@/components/page-header'
import PaperForm from '@/components/papers/paper-form'
import { requireDashboardOwner } from '@/lib/auth/dashboard-access'
import { createPaper } from '../actions'

export default async function NewPaperPage() {
  await requireDashboardOwner()

  return (
    <div>
      <PageHeader
        title="Add paper"
        description="Create a new paper and its core research record."
      />

      <PaperForm
        action={createPaper}
        submitLabel="Create paper"
        cancelHref="/papers"
        initialValues={{
          authors:
            'Bastián González-Bustamante',
        }}
      />
    </div>
  )
}
