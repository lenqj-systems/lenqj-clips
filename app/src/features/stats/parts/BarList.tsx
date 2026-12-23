import type { CSSProperties, ReactNode } from 'react'
import { cx } from '../../../ui/cx'
import styles from './Overview.module.css'
import panel from './Panel.module.css'

export interface BarRow {
  key: string
  name: ReactNode
  /** 0–1 of the full width. */
  share: number
  /** Two figures, each in a column of its own: "62%" and "8–5". */
  figures: readonly [lead: string, rest: string]
}

interface BarListProps {
  id: string
  title: string
  rows: readonly BarRow[]
  /**
   * Each bar is a part of a whole, as a map's wins are of its matches: it lies in a track with a tick at half.
   * Left out, the bars only measure up to each other.
   */
  ofWhole?: boolean
  /** How wide the names are. */
  nameWidth: string
  phoneNameWidth: string
}

/** A panel of labelled bars on one scale: maps by share won, weapons by kills. */
export function BarList({ id, title, rows, ofWhole = false, nameWidth, phoneNameWidth }: BarListProps) {
  const widths = { '--name': nameWidth, '--name-phone': phoneNameWidth } as CSSProperties
  return (
    <section aria-labelledby={id} className={cx(panel.panel, styles.bars)} style={widths}>
      <h2 id={id} className={panel.title}>
        {title}
      </h2>
      <div className={styles.barRows}>
        {rows.map((row) => (
          <div key={row.key} className={styles.bar}>
            <span className={styles.barName}>{row.name}</span>
            <span aria-hidden="true" className={cx(styles.track, ofWhole && styles.whole)}>
              <span className={styles.fill} style={{ width: `${(row.share * 100).toFixed(1)}%` }} />
              {ofWhole && <span className={styles.half} />}
            </span>
            <span className={cx(styles.figure, styles.lead, 'num')}>{row.figures[0]}</span>
            <span className={cx(styles.figure, 'num')}>{row.figures[1]}</span>
          </div>
        ))}
      </div>
    </section>
  )
}
