import type { ReactNode } from 'react'
import type { Picture } from '../domain/types'
import { cx } from './cx'
import styles from './LowerThird.module.css'
import { Avatar } from './Picture'

interface LowerThirdProps {
  name: string
  avatar?: Picture | undefined
  title: string
  meta: ReactNode
  size?: 'lg' | 'md'
  /** Wipe in when it appears (the system's one authored motion). */
  animate?: boolean
  /** The heading level of the title, when the band names the page's main thing. */
  as?: 'p' | 'h2' | 'h3'
  className?: string
}

/** Your name in the red band and the play's title on the plate, the way a broadcast shows a replay. */
export function LowerThird({ name, avatar, title, meta, size = 'lg', animate = true, as: Title = 'p', className }: LowerThirdProps) {
  const avatarSize = size === 'lg' ? 26 : 24
  return (
    <div className={cx(styles.lt, size === 'md' && styles.md, animate && styles.animate, className)}>
      <span className={styles.name}>
        <Avatar name={name} picture={avatar} size={avatarSize} radius={6} />
        <span className={styles.nameText}>{name}</span>
      </span>
      <span className={styles.plate}>
        <Title className={styles.title}>{title}</Title>
      </span>
      <span className={styles.meta}>{meta}</span>
      <span aria-hidden="true" className={styles.hook} />
    </div>
  )
}
