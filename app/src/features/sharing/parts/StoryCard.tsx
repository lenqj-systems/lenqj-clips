import type { CSSProperties } from 'react'
import type { Picture as PictureData } from '../../../domain/types'
import { cx } from '../../../ui/cx'
import { Logo } from '../../../ui/logo/Logo'
import { LowerThird } from '../../../ui/LowerThird'
import { Picture } from '../../../ui/Picture'
import styles from './StoryCard.module.css'

/** The story is drawn at this width and scaled to the size it is shown at, so it reads the same everywhere. */
const STORY_WIDTH = 285

interface StoryCardProps {
  picture: PictureData
  name: string
  avatar?: PictureData | undefined
  title: string
  facts: readonly string[]
  /** The player's page as it reads: "clips.lenqj.ro/frostbyte". */
  address: string
  /** The width it is shown at; the height follows 9:16. */
  width: number
  className?: string
}

/** The play as the 9:16 story it downloads as: the logo on top, a small lower third, the page's address at the bottom. */
export function StoryCard({ picture, name, avatar, title, facts, address, width, className }: StoryCardProps) {
  const scale = width / STORY_WIDTH
  return (
    <span
      role="img"
      aria-label={`Story: ${title}, with ${name} and ${address}`}
      className={cx(styles.frame, className)}
      style={{ width, '--scale': scale } as CSSProperties}
    >
      <span aria-hidden="true" className={styles.story}>
        <Picture picture={picture} alt="" />
        <span className={styles.shade} />
        <span className={styles.logo}>
          <Logo height={20} />
        </span>
        <span className={styles.band}>
          <LowerThird name={name} avatar={avatar} title={title} facts={facts} size="md" animate={false} />
        </span>
        <span className={styles.address}>{address}</span>
      </span>
    </span>
  )
}
