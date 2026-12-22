import { Fragment } from 'react'
import type { Fact } from '../domain/format'
import { cx } from './cx'
import styles from './Facts.module.css'

interface FactsProps {
  /** The one that matters most first. */
  facts: readonly Fact[]
  /**
   * `ends`, on a card or a row: the first at the start, the last at the far end.
   * `apart`, in a line: side by side with room between.
   */
  layout?: 'ends' | 'apart'
  className?: string
}

/**
 * What is said about something, every fact in a place of its own. Nothing is drawn between them:
 * position, room and weight tell them apart. A screen reader hears a comma.
 */
export function Facts({ facts, layout = 'apart', className }: FactsProps) {
  return (
    <span className={cx(styles.facts, styles[layout], 'num', className)}>
      {facts.map((fact, index) => (
        <Fragment key={index}>
          {index > 0 && <span className="visually-hidden">, </span>}
          {typeof fact === 'string' ? (
            <span className={cx(styles.fact, styles.words)}>{fact}</span>
          ) : (
            <span className={styles.fact}>
              <strong className={styles.value}>{fact[0]}</strong> {fact[1]}
            </span>
          )}
        </Fragment>
      ))}
    </span>
  )
}
