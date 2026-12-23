import { usePageTitle } from '../app/usePageTitle'
import { Button } from '../ui/Button'
import { PageMessage, type NextPage } from './PageMessage'

interface MissingProps {
  /** The answer is still on its way, or the one on screen is for another address. */
  waiting: boolean
  error: unknown
  retry: () => void
  /** Why there may be nothing here. */
  line?: string
  /** Where to go then, when somewhere is nearer than home. */
  next?: NextPage
}

/** A page named by its address while it has nothing to show: not yet, not loaded, or no such thing. */
export function Missing({ waiting, error, retry, line, next }: MissingProps) {
  if (waiting) return null
  if (error === undefined) return <NothingHere line={line} next={next} />
  return (
    <PageMessage title="This page didn’t load." line="Check your internet, or try again in a moment.">
      <Button variant="next" onClick={retry}>
        Try again
      </Button>
    </PageMessage>
  )
}

export function NothingHere({ line = 'This page doesn’t exist.', next }: { line?: string | undefined; next?: NextPage | undefined }) {
  usePageTitle('Not found')
  return <PageMessage title="Nothing here." line={line} next={next} />
}
