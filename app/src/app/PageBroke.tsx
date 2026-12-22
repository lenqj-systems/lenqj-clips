import { PageMessage } from '../parts/PageMessage'
import { Button } from '../ui/Button'
import { usePageTitle } from './usePageTitle'

/**
 * In place of a page that could not be shown. Mostly it is one opened before a new version of the site
 * went up, whose files are gone: loading it again brings the new ones.
 */
export function PageBroke() {
  usePageTitle('Didn’t load')
  return (
    <PageMessage title="This page didn’t load." line="Reload it to try again.">
      <Button variant="next" onClick={() => window.location.reload()}>
        Reload
      </Button>
    </PageMessage>
  )
}
