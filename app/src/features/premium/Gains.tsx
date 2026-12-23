import { cx } from '../../ui/cx'
import { Icon } from '../../ui/Icon'
import styles from './Premium.module.css'

interface GainsProps {
  gains: readonly string[]
  /** Two columns where there is room. */
  wide?: boolean
}

/** What Premium adds, a line each. */
export function Gains({ gains, wide = false }: GainsProps) {
  return (
    <ul className={cx(styles.gains, wide && styles.gainsWide)}>
      {gains.map((gain) => (
        <li key={gain}>
          <Icon name="check" size={17} stroke={2.4} />
          {gain}
        </li>
      ))}
    </ul>
  )
}
