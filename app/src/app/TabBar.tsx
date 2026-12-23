import { Icon } from '../ui/Icon'
import type { FeatureDefinition } from './features'
import { NavItem } from './NavItem'
import styles from './TabBar.module.css'

export function TabBar({ items }: { items: readonly FeatureDefinition[] }) {
  return (
    <nav aria-label="Main" className={styles.bar}>
      {items.map((feature) => (
        <NavItem key={feature.id} feature={feature} className={styles.tab}>
          <span className={styles.icon}>
            {feature.nav && <Icon name={feature.nav.icon} size="lg" />}
            {feature.Badge && <feature.Badge className={styles.badge} />}
          </span>
          <span className={styles.label}>{feature.title}</span>
        </NavItem>
      ))}
    </nav>
  )
}
