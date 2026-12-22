import type { ProfileStats } from '../../domain/social'
import type { TrustLevel } from '../../domain/stats'
import { cx } from '../../ui/cx'
import styles from './StatStrip.module.css'

const TRUST: Readonly<Record<TrustLevel, string>> = { low: 'Low', fair: 'Fair', good: 'Good', high: 'High' }

/** The numbers a player shows on their page, in one strip: label over value; trust last, as our estimate. */
export function StatStrip({ stats, trust }: { stats?: ProfileStats; trust?: TrustLevel }) {
  const items = stats
    ? [
        { label: 'Rating', value: stats.rating.toFixed(2) },
        { label: 'K/D', value: stats.kd.toFixed(2) },
        { label: 'ADR', value: String(Math.round(stats.adr)) },
        { label: 'Headshots', value: `${Math.round(stats.headshotPercent)}%` },
        { label: 'Win rate', value: `${Math.round(stats.winPercent)}%` },
      ]
    : []
  // One or two parts alone sit on a strip of their own width, not across the page.
  const few = items.length + (trust ? 1 : 0) < 3
  return (
    <dl className={cx(styles.strip, few && styles.few)}>
      {items.map((item) => (
        <div key={item.label} className={styles.item}>
          <dt className={styles.label}>{item.label}</dt>
          <dd className={cx(styles.value, 'num')}>{item.value}</dd>
        </div>
      ))}
      {trust && (
        <div className={styles.item}>
          <dt className={styles.label}>Trust</dt>
          <dd className={styles.value}>{TRUST[trust]}</dd>
          <dd className={styles.note}>Our estimate</dd>
        </div>
      )}
    </dl>
  )
}
