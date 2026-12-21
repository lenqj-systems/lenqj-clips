import type { CSSProperties, ReactNode } from 'react'
import { cx } from '../../../ui/cx'
import styles from './Overview.module.css'
import panel from './Panel.module.css'

export interface BarRow {
  key: string
  name: ReactNode
  /** 0–1 of the track. */
  share: number
  figure: ReactNode
}

interface BarListProps {
  id: string
  title: string
  rows: readonly BarRow[]
  /** A tick at half the track: maps mark 50% won. */
  half?: boolean
  /** Column widths: the names, and the figures on the right. */
  nameWidth: string
  figureWidth: string
  phoneNameWidth: string
}

/** A panel of labelled bars on one scale: maps by share won, weapons by kills. */
export function BarList({ id, title, rows, half = false, nameWidth, figureWidth, phoneNameWidth }: BarListProps) {
  const widths = { '--name': nameWidth, '--figure': figureWidth, '--name-phone': phoneNameWidth } as CSSProperties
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
          <span className={cx(styles.figure, 'num')}>{row.figure}</span>
        </div>
      ))}
    </section>
  )
}
