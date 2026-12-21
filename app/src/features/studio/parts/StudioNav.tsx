import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { pathTo } from '../../../app/features'
import { usePhone } from '../../../ui/useMediaQuery'
import styles from './parts.module.css'

export type StudioSection = 'edits' | 'montage' | 'match' | 'loadout'

/** Studio's sections. Phones get the short names. */
export function StudioNav({ counts }: { counts?: Partial<Record<StudioSection, number>> }) {
  const phone = usePhone()
  const { pathname } = useLocation()
  const [params] = useSearchParams()
  const studio = pathTo('studio') ?? '/studio'
  const items: { id: StudioSection; to: string; label: string; short: string }[] = [
    { id: 'edits', to: studio, label: 'Edits', short: 'Edits' },
    { id: 'montage', to: pathTo('studio-montage') ?? studio, label: 'Your montage', short: 'Montage' },
    { id: 'match', to: `${studio}?tab=match`, label: 'From a match', short: 'Match' },
    { id: 'loadout', to: pathTo('studio-loadout') ?? studio, label: 'Loadout', short: 'Loadout' },
  ]
  const current: StudioSection | undefined =
    pathname === items[1]?.to ? 'montage' : pathname === items[3]?.to ? 'loadout' : pathname === studio ? (params.get('tab') === 'match' ? 'match' : 'edits') : undefined

  return (
    <nav aria-label="Studio" className={styles.nav}>
      {items.map((item) => (
        <Link key={item.id} to={item.to} className={styles.navLink} aria-current={item.id === current ? 'page' : undefined}>
          {phone ? item.short : item.label}
          {counts?.[item.id] !== undefined && <span className="num muted">{counts[item.id]}</span>}
        </Link>
      ))}
    </nav>
  )
}
