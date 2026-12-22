import type { Player } from '../../domain/types'
import { cx } from '../../ui/cx'
import { Avatar } from '../../ui/Picture'
import styles from './Premium.module.css'

export type BrandSize = 'sm' | 'lg' | 'xl'

interface BrandCardProps {
  name: string
  avatar?: Player['avatar']
  lines: readonly string[]
  size?: BrandSize
}

const SIZE_CLASS: Record<BrandSize, string | undefined> = { sm: styles.small, lg: undefined, xl: styles.xl }

/** The card a Premium video opens with: the player's name and a line under it. */
export function BrandCard({ name, avatar, lines, size = 'lg' }: BrandCardProps) {
  return (
    <span className={cx(styles.brandCard, SIZE_CLASS[size])}>
      <span className={styles.introCard}>
        <Avatar name={name} picture={avatar} size={{ sm: 34, lg: 52, xl: 78 }[size]} radius="var(--r-md)" />
        <span className={styles.introText}>
          <span className={styles.introName}>{name}</span>
          {lines.length > 0 && (
            <span className={styles.introLine}>
              {lines.map((line, i) => (
                <span key={i}>{i > 0 ? `· ${line}` : line}</span>
              ))}
            </span>
          )}
        </span>
      </span>
    </span>
  )
}

/** The card a Premium video closes with: the player, their page and the match's score. */
export function OutroCard({ name, avatar, lines, size = 'lg' }: BrandCardProps) {
  return (
    <span className={cx(styles.brandCard, SIZE_CLASS[size])}>
      <span className={styles.outroCard}>
        <Avatar name={name} picture={avatar} size={{ sm: 30, lg: 56, xl: 72 }[size]} />
        <span className={styles.outroName}>{name}</span>
        {lines.map((line, i) => (
          <span key={i} className={i === 0 ? styles.outroLine : styles.outroLineSoft}>
            {line}
          </span>
        ))}
      </span>
    </span>
  )
}
