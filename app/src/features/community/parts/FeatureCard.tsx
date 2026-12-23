import { duration, said } from '../../../domain/format'
import type { Clip } from '../../../domain/types'
import { cx } from '../../../ui/cx'
import { Keyline } from '../../../ui/Keyline'
import { LowerThird } from '../../../ui/LowerThird'
import { Frame, Picture } from '../../../ui/Picture'
import { Pill } from '../../../ui/Pill'
import { usePhone } from '../../../ui/useMediaQuery'
import styles from './FeatureCard.module.css'

interface FeatureCardProps {
  clip: Clip
  /** On the band, under the title: "61.2K +rep" and "Nuke". */
  facts: readonly string[]
  /** A word on the picture's top left: "No. 1 this week". */
  badge?: string
  /** "16 / 9" for a page's lead, "16 / 10" beside a panel. */
  ratio?: string
  /** The player's own: the keyline around it. */
  own?: boolean
  /** The name band's size; a phone always takes the smaller one. */
  band?: 'lg' | 'md'
  onOpen: () => void
  className?: string
}

/** The one clip a section leads with: big, with the name band over it, the way a broadcast shows a replay. */
export function FeatureCard({ clip, facts, badge, ratio = '16 / 9', own = false, band = 'lg', onOpen, className }: FeatureCardProps) {
  const phone = usePhone()
  const length = duration(clip.durationSec)
  const frame = (
    <Frame ratio={ratio} radius={own ? undefined : 'var(--r-row)'} className={styles.frame}>
      <Picture picture={clip.picture} alt="" />
      {badge && (
        <Pill tone="bone" className={styles.badge}>
          {badge}
        </Pill>
      )}
      <Pill numeric className={styles.length}>
        {length}
      </Pill>
      <LowerThird
        name={clip.creator.name}
        avatar={clip.creator.avatar}
        title={clip.title}
        facts={facts}
        size={phone ? 'md' : band}
        animate={false}
        className={styles.band}
      />
    </Frame>
  )
  return (
    <button
      type="button"
      className={cx(styles.feature, className)}
      onClick={onOpen}
      aria-label={`Watch ${clip.title}${own ? ', yours' : ` by ${clip.creator.name}`}${badge ? `, ${badge}` : ''}, ${said([...facts, length])}`}
    >
      {own ? <Keyline className={styles.line}>{frame}</Keyline> : frame}
    </button>
  )
}
