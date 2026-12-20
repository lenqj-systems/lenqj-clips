import { NavLink } from 'react-router-dom'
import { Icon } from '../ui/Icon'
import type { FeatureDefinition } from './features'
import styles from './TabBar.module.css'

export function TabBar({ items }: { items: readonly FeatureDefinition[] }) {
  return (
    <nav aria-label="Main" className={styles.bar}>
      {items.map((feature) => (
        <NavLink key={feature.id} to={feature.path} className={styles.tab}>
          <span className={styles.icon}>
            {feature.nav && <Icon name={feature.nav.icon} size={22} />}
            {feature.Badge && <feature.Badge className={styles.badge} />}
          </span>
          <span className={styles.label}>{feature.title}</span>
        </NavLink>
      ))}
    </nav>
  )
}
