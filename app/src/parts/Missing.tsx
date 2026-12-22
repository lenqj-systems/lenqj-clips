import { usePageTitle } from '../app/usePageTitle'
import { Button } from '../ui/Button'
import { PageMessage } from './PageMessage'

interface MissingProps {
  /** The answer is still on its way, or the one on screen is for another address. */
  waiting: boolean
  error: unknown
  retry: () => void
  /** Why there may be nothing here. */
  line?: string
}

/** A page named by its address while it has nothing to show: not yet, not loaded, or no such thing. */
export function Missing({ waiting, error, retry, line }: MissingProps) {
  if (waiting) return null
  if (error === undefined) return <NothingHere line={line} />
  return (
    <PageMessage title="This page didn’t load." line="Check your internet, or try again in a moment.">
      <Button variant="next" onClick={retry}>
        Try again
      </Button>
    </PageMessage>
  )
}

export function NothingHere({ line = 'This page doesn’t exist.' }: { line?: string | undefined }) {
  usePageTitle('Not found')
  return <PageMessage title="Nothing here." line={line} />
}
