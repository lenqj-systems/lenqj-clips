import { Fragment } from 'react'
import type { Picture } from '../domain/types'
import { cx } from './cx'
import styles from './LowerThird.module.css'
import { Avatar } from './Picture'
import { WholeScore } from './WholeScore'

interface LowerThirdProps {
  name: string
  avatar?: Picture | undefined
  title: string
  /** Under the title, each in a cell of its own: "Round 17", "AK-47", "5 kills in 21 seconds". */
  facts?: readonly string[]
  size?: 'lg' | 'md'
  /** Wipe in when it appears (the system's one authored motion). */
  animate?: boolean
  /** The heading level of the title, when the band names the page's main thing. */
  as?: 'p' | 'h2' | 'h3'
  className?: string
}

/** Your name in the red band and the play's title on the plate, the way a broadcast shows a replay. */
export function LowerThird({ name, avatar, title, facts = [], size = 'lg', animate = true, as: Title = 'p', className }: LowerThirdProps) {
  return (
    <div className={cx(styles.lt, size === 'md' && styles.md, facts.length === 0 && styles.bare, animate && styles.animate, className)}>
      <span className={styles.name}>
        <Avatar name={name} picture={avatar} size={size === 'lg' ? 28 : 24} radius="var(--r-xs)" />
        <span className={styles.nameText}>{name}</span>
      </span>
      <span className={styles.plate}>
        <Title className={styles.title}>
          <WholeScore>{title}</WholeScore>
        </Title>
      </span>
      {facts.length > 0 && (
        <span className={styles.facts}>
          {facts.map((fact, index) => (
            <Fragment key={index}>
              {index > 0 && <span className="visually-hidden">, </span>}
              <span className={styles.fact}>{fact}</span>
            </Fragment>
          ))}
        </span>
      )}
      <span aria-hidden="true" className={styles.hook} />
    </div>
  )
}
