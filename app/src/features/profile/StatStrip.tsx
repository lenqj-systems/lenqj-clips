import type { ProfileStats } from '../../domain/social'
import styles from './StatStrip.module.css'

/** The numbers a player shows on their page, in one strip: label over value. */
export function StatStrip({ stats }: { stats: ProfileStats }) {
  const items = [
    { label: 'Rating', value: stats.rating.toFixed(2) },
    { label: 'K/D', value: stats.kd.toFixed(2) },
    { label: 'ADR', value: String(Math.round(stats.adr)) },
    { label: 'Headshots', value: `${Math.round(stats.headshotPercent)}%` },
    { label: 'Win rate', value: `${Math.round(stats.winPercent)}%` },
  ]
  return (
    <dl className={styles.strip}>
      {items.map((item) => (
        <div key={item.label} className={styles.item}>
          <dt className={styles.label}>{item.label}</dt>
          <dd className={`${styles.value} num`}>{item.value}</dd>
        </div>
      ))}
    </dl>
  )
}
