import { duration } from '../../../domain/format'
import type { Clip } from '../../../domain/types'
import { cx } from '../../../ui/cx'
import { Keyline } from '../../../ui/Keyline'
import { Frame, Picture } from '../../../ui/Picture'
import { Pill } from '../../../ui/Pill'
import styles from './ClipRow.module.css'

interface ClipRowProps {
  clip: Clip
  /** The line under the title: "31K views · 4 days ago". */
  meta: string
  /** The player's own: the keyline on the thumbnail. */
  own?: boolean
  onOpen: () => void
  className?: string
}

/** A clip as a row: a 16:9 thumbnail with its length, the title over one line. */
export function ClipRow({ clip, meta, own = false, onOpen, className }: ClipRowProps) {
  const length = duration(clip.durationSec)
  const thumb = (
    <Frame ratio="16 / 9" radius={own ? 7 : 'var(--r-md)'}>
      <Picture picture={clip.picture} alt="" />
      <Pill numeric className={styles.length}>
        {length}
      </Pill>
    </Frame>
  )
  return (
    <button
      type="button"
      className={cx(styles.row, className)}
      onClick={onOpen}
      aria-label={`Watch ${clip.title}${own ? ', yours' : ` by ${clip.creator.name}`}, ${meta}, ${length}`}
    >
      {own ? <Keyline className={styles.keyline}>{thumb}</Keyline> : thumb}
      <span className={styles.text}>
        <span className={styles.title}>{clip.title}</span>
        <span className={cx(styles.meta, 'num')}>{meta}</span>
      </span>
    </button>
  )
}
