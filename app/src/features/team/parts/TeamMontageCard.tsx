import type { ReactNode } from 'react'
import { duration } from '../../../domain/format'
import type { Picture as PictureData } from '../../../domain/types'
import { cx } from '../../../ui/cx'
import { Facts } from '../../../ui/Facts'
import { Icon } from '../../../ui/Icon'
import { Keyline } from '../../../ui/Keyline'
import { Frame, Picture } from '../../../ui/Picture'
import { Pill } from '../../../ui/Pill'
import { usePhone } from '../../../ui/useMediaQuery'
import { Faces } from './Faces'
import styles from './parts.module.css'

interface TeamMontageCardProps {
  picture: PictureData
  durationSec: number
  /** Who has a play in it, as faces on the frame. Left out for one player's own montage. */
  people?: readonly { name: string; avatar?: PictureData | undefined }[]
  /** The player's own face gets a ring. */
  you?: string
  /** Where each play starts, as shares of the length: the marks on its line. */
  ticks?: readonly number[]
  /** What it is, for screen readers: "Watch Week of 30 Nov, 10 plays, 2:28". */
  label: string
  /** Leave out while there is nothing to watch yet. */
  onOpen?: () => void
  /** The broadcast band over the frame: the big card of a page. */
  band?: ReactNode
  /** The title over the frame, and what else there is to say, where a band does not fit. */
  caption?: { title: string; facts: readonly string[] }
  size?: 'lg' | 'sm'
  /** Being cut: the frame waits under a veil. */
  cutting?: boolean
  /** One player's own montage: the off-white keyline. */
  own?: boolean
  eager?: boolean
  className?: string
}

/** A montage as a 16:9 card: a team's has no keyline (it is no one player's), an own one does. */
export function TeamMontageCard({
  picture,
  durationSec,
  people,
  you,
  ticks = [],
  label,
  onOpen,
  band,
  caption,
  size = 'lg',
  cutting = false,
  own = false,
  eager = false,
  className,
}: TeamMontageCardProps) {
  const phone = usePhone()
  const open = cutting ? undefined : onOpen
  const frame = (
    <Frame ratio="16 / 9" radius={own ? undefined : 'var(--r-md)'}>
      <Picture picture={picture} alt="" eager={eager} />
      <span aria-hidden="true" className={styles.shade} />
      {people && people.length > 0 && <Faces people={people} you={you} size={size === 'lg' ? 32 : phone ? 24 : 28} className={styles.montageFaces} />}
      {caption && (
        <span aria-hidden="true" className={styles.caption}>
          <span className={styles.captionTitle}>{caption.title}</span>
          <Facts facts={caption.facts} className={styles.captionFacts} />
        </span>
      )}
      {open && (
        <span aria-hidden="true" className={cx(styles.play, band !== undefined && styles.bandPlay)}>
          <Icon name="play" size={band !== undefined ? 'lg' : size === 'sm' && phone ? 'sm' : 'md'} />
        </span>
      )}
      <Pill numeric className={cx(styles.length, band !== undefined && styles.bandLength)}>
        {duration(durationSec)}
      </Pill>
      {ticks.length > 0 && (
        <span aria-hidden="true" className={styles.ticks}>
          {ticks.map((tick, index) => (
            <span key={index} className={styles.tick} style={{ left: `${tick * 100}%` }} />
          ))}
        </span>
      )}
      {cutting && <span aria-hidden="true" className={styles.cutting} />}
    </Frame>
  )
  const framed = own ? (
    <span className={cx(styles.montageLift, styles.liftPlain)}>
      <Keyline>{frame}</Keyline>
    </span>
  ) : (
    <span className={styles.montageLift}>{frame}</span>
  )

  return (
    <div className={cx(styles.wrap, size === 'sm' && styles.small, className)}>
      {open ? (
        <button type="button" className={styles.montage} onClick={open} aria-label={label}>
          {framed}
        </button>
      ) : (
        <div role="img" aria-label={label} className={styles.montage}>
          {framed}
        </div>
      )}
      {band !== undefined && (
        <div aria-hidden="true" className={styles.bandSlot}>
          {band}
        </div>
      )}
    </div>
  )
}
