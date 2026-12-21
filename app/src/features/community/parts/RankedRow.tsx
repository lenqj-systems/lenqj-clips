import { compact, duration } from '../../../domain/format'
import type { Clip } from '../../../domain/types'
import { Keyline } from '../../../ui/Keyline'
import { Frame, Picture } from '../../../ui/Picture'
import { Pill } from '../../../ui/Pill'
import { usePhone } from '../../../ui/useMediaQuery'
import { byLine } from '../words'
import styles from './RankedRow.module.css'

interface RankedRowProps {
  clip: Clip
  rank: number
  /** The player's own: the keyline on its thumbnail. */
  own?: boolean
  onOpen: () => void
}

/** A place in a ranking: the number, the thumbnail with its length, the title over who and where, the +rep. */
export function RankedRow({ clip, rank, own = false, onOpen }: RankedRowProps) {
  const phone = usePhone()
  const rep = `${compact(clip.rep)} +rep`
  const thumb = (
    <Frame ratio="16 / 9" radius={own ? 7 : 'var(--r-md)'}>
      <Picture picture={clip.picture} alt="" />
      <Pill numeric className={styles.duration}>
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
      <span aria-hidden="true" className={`${styles.rank} num`}>
        {rank}
      </span>
      {own ? <Keyline className={styles.keyline}>{thumb}</Keyline> : thumb}
      <span className={styles.text}>
        <span className={styles.title}>{clip.title}</span>
        <span className={styles.meta}>{phone ? `${clip.creator.name} · ${rep}` : byLine(clip)}</span>
      </span>
      {!phone && <span className={`${styles.rep} num`}>{rep}</span>}
    </button>
  )
}
