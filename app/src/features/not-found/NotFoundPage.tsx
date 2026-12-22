import { usePageTitle } from '../../app/usePageTitle'
import { PageMessage } from '../../parts/PageMessage'

export default function NotFoundPage() {
  usePageTitle('Not found')
  return <PageMessage title="Nothing here." line="This page doesn’t exist." />
}
