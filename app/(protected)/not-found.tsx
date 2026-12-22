import PageProblem from '@/components/page-problem'
import ButtonLink from '@/components/ui/button-link'

// Renders inside the signed-in layout, for records that do not exist.
export default function ProtectedNotFound() {
  return (
    <PageProblem
      title="Not found"
      message="This record does not exist, was deleted, or is not available to your account."
    >
      <ButtonLink
        href="/"
        variant="secondary"
      >
        Go to the start page
      </ButtonLink>
    </PageProblem>
  )
}
