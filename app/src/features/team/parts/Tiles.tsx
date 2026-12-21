import { cx } from '../../../ui/cx'
import styles from './tiles.module.css'

export interface Tile {
  label: string
  value: string
  sub?: string
}

/** A row of numbers with rules between them: the top of a stats page. */
export function Tiles({ tiles, className }: { tiles: readonly Tile[]; className?: string }) {
  return (
    <dl className={cx(styles.tiles, className)}>
      {tiles.map((tile) => (
        <div key={tile.label} className={styles.tile}>
          <dt className={styles.label}>{tile.label}</dt>
          <dd className={cx(styles.value, 'num')}>{tile.value}</dd>
          {tile.sub && <dd className={cx(styles.sub, 'num')}>{tile.sub}</dd>}
        </div>
      ))}
    </dl>
  )
}
