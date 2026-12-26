import { useLocation, useSearchParams } from 'react-router-dom'
import { pathTo } from '../../../app/features'
import { offered } from '../../../config/site'
import { PageTabs } from '../../../ui/PageTabs'
import { usePhone } from '../../../ui/useMediaQuery'

interface StudioNavProps {
  /** How many there are, once that is known. None is no number worth showing. */
  edits?: number | undefined
  montages?: number | undefined
}

/** Studio's sections, as many as this build of the site has. Where a phone has no room for all their names, they get short ones and no counts. */
export function StudioNav({ edits, montages }: StudioNavProps) {
  const { pathname } = useLocation()
  const [params] = useSearchParams()
  const studio = pathTo('studio')
  const picking = params.get('tab') === 'match'
  const short = usePhone() && offered('edits')
  const counted = (count: number | undefined) => (short ? undefined : count || undefined)
  return (
    <PageTabs
      label="Studio"
      pages={[
        { to: offered('edits') ? studio : undefined, label: 'Edits', count: counted(edits), current: pathname === studio && !picking },
        { to: pathTo('studio-montage'), label: short ? 'Montage' : 'New montage' },
        { to: offered('kills') && studio ? `${studio}?tab=match` : undefined, label: short ? 'Match' : 'From a match', current: pathname === studio && picking },
        { to: pathTo('studio-loadout'), label: 'Loadout' },
        { to: pathTo('studio-montages'), label: short ? 'Yours' : 'Your montages', count: counted(montages) },
      ]}
    />
  )
}
