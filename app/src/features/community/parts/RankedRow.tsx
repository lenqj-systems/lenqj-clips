import { duration, rep as repOf } from '../../../domain/format'
import type { Clip } from '../../../domain/types'
import { Facts } from '../../../ui/Facts'
import { Keyline } from '../../../ui/Keyline'
import { Frame, Picture } from '../../../ui/Picture'
import { Pill } from '../../../ui/Pill'
import { usePhone } from '../../../ui/useMediaQuery'
import { WholeScore } from '../../../ui/WholeScore'
import styles from './RankedRow.module.css'

interface RankedRowProps {
  clip: Clip
  rank: number
  /** The player's own: the keyline on its thumbnail. */
  own?: boolean
  onOpen: () => void
}

/** A place in a ranking: the number, the thumbnail with its length, the title over who made it, the +rep at the end. */
export function RankedRow({ clip, rank, own = false, onOpen }: RankedRowProps) {
  const phone = usePhone()
  const rep = repOf(clip.rep)
  const thumb = (
    <Frame ratio="16 / 9" radius={own ? undefined : 'var(--r-md)'}>
      <Picture picture={clip.picture} alt="" />
      <Pill className={styles.duration}>
        {duration(clip.durationSec)}
      </Pill>
    </Frame>
  )
  return (
    <button
      type="button"
      className={styles.row}
      onClick={onOpen}
      aria-label={`Watch ${clip.title}${own ? ', yours' : ` by ${clip.creator.name}`}, number ${rank}, ${rep}`}
    >
      <span aria-hidden="true" className={styles.rank}>
        {rank}
      </span>
      {own ? <Keyline thin>{thumb}</Keyline> : thumb}
      <span className={styles.text}>
        <span className={styles.title}>
          <WholeScore>{clip.title}</WholeScore>
        </span>
        <Facts facts={phone ? [clip.creator.name, rep] : [clip.creator.name]} layout="ends" className={styles.meta} />
      </span>
      {!phone && <span className={styles.rep}>{rep}</span>}
    </button>
  )
}
