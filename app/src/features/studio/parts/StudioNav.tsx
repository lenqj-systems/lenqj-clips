import { useLocation, useSearchParams } from 'react-router-dom'
import { pathTo } from '../../../app/features'
import { usePhone } from '../../../ui/useMediaQuery'
import { PageTabs } from '../../../ui/PageTabs'
import styles from './parts.module.css'

interface StudioNavProps {
  counts?: { edits?: number | undefined; montage?: number | undefined }
}

/** Studio's sections. Phones get the short names. */
export function StudioNav({ counts }: StudioNavProps) {
  const phone = usePhone()
  const { pathname } = useLocation()
  const [params] = useSearchParams()
  const studio = pathTo('studio')
  const picking = params.get('tab') === 'match'
  return (
    <PageTabs
      label="Studio"
      className={styles.nav}
      pages={[
        { to: studio, label: 'Edits', count: counts?.edits, current: pathname === studio && !picking },
        { to: pathTo('studio-montage'), label: phone ? 'Montage' : 'Your montage', count: counts?.montage },
        { to: studio && `${studio}?tab=match`, label: phone ? 'Match' : 'From a match', current: pathname === studio && picking },
        { to: pathTo('studio-loadout'), label: 'Loadout' },
      ]}
    />
  )
}
