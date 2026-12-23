import type { CSSProperties } from 'react'
import { cx } from './cx'
import { Icon } from './Icon'
import { usePhone } from './useMediaQuery'
import styles from './Tiles.module.css'

export interface Tile {
  label: string
  value: string
  /** How it changed: "+0.08" going up, "−10 pts" going down. */
  change?: { text: string; up: boolean }
  /** A quieter line under the number: "of 16 matches". */
  sub?: string
}

interface TilesProps {
  tiles: readonly Tile[]
  /** The line under them: what the changes compare. */
  caption?: string
  /** Hairlines above and below, smaller numbers: a match's own numbers. */
  framed?: boolean
  className?: string
}

/** How many numbers a phone puts in each row: three, and two where three would leave one on its own. */
function phoneRows(count: number): number[] {
  if (count < 4) return [count]
  const twos = (3 - (count % 3)) % 3
  return [...Array<number>(twos).fill(2), ...Array<number>((count - twos * 2) / 3).fill(3)]
}

/**
 * Headline numbers in a row, with hairlines between them: the top of Stats, a match, a team.
 * The arrows say which way, never whether it is good.
 */
export function Tiles({ tiles, caption, framed = false, className }: TilesProps) {
  const phone = usePhone()
  const withChange = tiles.some((tile) => tile.change)
  const places = phoneRows(tiles.length).flatMap((inRow, row) => Array.from({ length: inRow }, (_, i) => ({ span: 6 / inRow, row, start: i === 0 })))
  return (
    <div className={cx(framed ? styles.framed : styles.block, className)}>
      <dl className={styles.tiles} style={{ '--tiles': tiles.length } as CSSProperties}>
        {tiles.map((tile, i) => (
          <div
            key={tile.label}
            className={styles.tile}
            data-row={places[i]?.row}
            data-row-start={places[i]?.start || undefined}
            style={{ '--span': places[i]?.span } as CSSProperties}
          >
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
              {tile.sub && <span className={cx(styles.sub, 'num')}>{tile.sub}</span>}
            </dd>
          </div>
        ))}
      </dl>
      {caption && <p className={styles.caption}>{caption}</p>}
    </div>
  )
}
