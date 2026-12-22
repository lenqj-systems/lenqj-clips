import type { CSSProperties, ReactNode } from 'react'
import { cx } from '../../../ui/cx'
import styles from './Overview.module.css'
import panel from './Panel.module.css'

export interface BarRow {
  key: string
  name: ReactNode
  /** 0–1 of the track. */
  share: number
  /** Two figures, each in a column of its own: "62%" and "8–5". */
  figures: readonly [lead: string, rest: string]
}

interface BarListProps {
  id: string
  title: string
  rows: readonly BarRow[]
  /** A tick at half the track: maps mark 50% won. */
  half?: boolean
  /** How wide the names are. */
  nameWidth: string
  phoneNameWidth: string
}

/** A panel of labelled bars on one scale: maps by share won, weapons by kills. */
export function BarList({ id, title, rows, half = false, nameWidth, phoneNameWidth }: BarListProps) {
  const widths = { '--name': nameWidth, '--name-phone': phoneNameWidth } as CSSProperties
  return (
    <section aria-labelledby={id} className={cx(panel.panel, styles.bars)} style={widths}>
      <h2 id={id} className={panel.title}>
        {title}
      </h2>
      {rows.map((row) => (
        <div key={row.key} className={styles.bar}>
          <span className={styles.barName}>{row.name}</span>
          <span aria-hidden="true" className={styles.track}>
            <span className={styles.fill} style={{ width: `${(row.share * 100).toFixed(1)}%` }} />
            {half && <span className={styles.half} />}
          </span>
          <span className={cx(styles.figure, styles.lead, 'num')}>{row.figures[0]}</span>
          <span className={cx(styles.figure, 'num')}>{row.figures[1]}</span>
        </div>
      ))}
    </section>
  )
}
