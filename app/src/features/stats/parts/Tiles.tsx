import type { CSSProperties } from 'react'
import { cx } from '../../../ui/cx'
import { Icon } from '../../../ui/Icon'
import { usePhone } from '../../../ui/useMediaQuery'
import styles from './Tiles.module.css'

export interface Tile {
  label: string
  value: string
  /** How it changed: "+0.08" going up, "−10 pts" going down. */
  change?: { text: string; up: boolean }
}

interface TilesProps {
  tiles: readonly Tile[]
  /** The line under them: what the changes compare. */
  caption?: string
  /** Hairlines above and below, smaller numbers: a match's own numbers. */
  framed?: boolean
  /** Columns on a phone. */
  phoneColumns?: 2 | 3
  className?: string
}

/** Headline numbers in a row, with hairlines between them. The arrows say which way, never whether it is good. */
export function Tiles({ tiles, caption, framed = false, phoneColumns = 3, className }: TilesProps) {
  const phone = usePhone()
  const withChange = tiles.some((tile) => tile.change)
  return (
    <div className={cx(framed ? styles.framed : styles.block, className)}>
      <dl
        className={styles.tiles}
        data-phone={phoneColumns}
        style={{ '--tiles': tiles.length, '--tiles-phone': phoneColumns } as CSSProperties}
      >
        {tiles.map((tile) => (
          <div key={tile.label} className={styles.tile}>
            <dt className={styles.label}>{tile.label}</dt>
            <dd className={styles.data}>
              <span className={cx(styles.value, 'num')}>{tile.value}</span>
              {withChange && (
                <span className={cx(styles.change, 'num')}>
                  {tile.change && (
                    <>
                      <Icon name={tile.change.up ? 'up' : 'down'} size={phone ? 13 : 14} stroke={2.2} />
                      {tile.change.text}
                    </>
                  )}
                </span>
              )}
            </dd>
          </div>
        ))}
      </dl>
      {caption && <p className={styles.caption}>{caption}</p>}
    </div>
  )
}
