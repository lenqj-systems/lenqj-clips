import type { ReactNode } from 'react'
import { duration } from '../domain/format'
import type { Play } from '../domain/types'
import { cx } from './cx'
import { Sheen } from './Keyline'
import styles from './MediaCard.module.css'
import { Pill } from './Pill'
import { Frame, Picture } from './Picture'

interface PlayFaceProps {
  play: Pick<Play, 'picture' | 'tag' | 'durationSec'>
  /** The player's own: the off-white keyline around it. */
  own?: boolean
  /** The best play of a set: the foil frame. */
  best?: boolean
  /** At the top of the picture: "Best play", a tick. */
  children?: ReactNode
  className?: string | undefined
}

/** A play's 9:16 picture with its kind and length on it: the face of every card that shows or picks a play. */
export function PlayFace({ play, own = true, best = false, children, className }: PlayFaceProps) {
  return (
    <span className={cx(own && styles.keyline, best && styles.foil, styles.shape, className)} style={{ aspectRatio: '9 / 16' }}>
      <Frame radius={own ? undefined : 'var(--r-frame)'} className={styles.face}>
        <Picture picture={play.picture} alt="" />
        {best && <Sheen />}
        <span aria-hidden="true" className={styles.shade} />
        {children}
        <span className={styles.pillRow}>
          <Pill className={styles.kind}>
            <span className={styles.clip}>{play.tag}</span>
          </Pill>
          <Pill numeric className={styles.length}>
            {duration(play.durationSec)}
          </Pill>
        </span>
      </Frame>
    </span>
  )
}
