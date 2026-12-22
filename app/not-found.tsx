import PageProblem from '@/components/page-problem'
import ButtonLink from '@/components/ui/button-link'

export default function NotFound() {
  return (
    <main className="min-h-screen bg-oxford-off-white px-6 py-16 text-oxford-charcoal">
      <PageProblem
        title="Page not found"
        message="There is no page at this address."
      >
        <ButtonLink
          href="/"
          variant="secondary"
        >
          Go to the start page
        </ButtonLink>
      </PageProblem>
    </main>
  )
}
