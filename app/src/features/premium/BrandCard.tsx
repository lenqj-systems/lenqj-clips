import type { Player } from '../../domain/types'
import { Avatar } from '../../ui/Picture'
import styles from './Premium.module.css'

interface BrandCardProps {
  name: string
  avatar?: Player['avatar']
  lines: readonly string[]
}

/** The card a Premium video opens with: the player's name and a line under it. */
export function BrandCard({ name, avatar, lines }: BrandCardProps) {
  return (
    <span className={styles.brandCard}>
      <span className={styles.introCard}>
        <Avatar name={name} picture={avatar} size="11cqw" radius="2cqw" />
        <span className={styles.introText}>
          <span className={styles.introName}>{name}</span>
          {lines.length > 0 && (
            <span className={styles.introLine}>
              {lines.map((line, i) => (
                <span key={i}>{line}</span>
              ))}
            </span>
          )}
        </span>
      </span>
    </span>
  )
}

/** The card a Premium video closes with: the player, their page and the match's score. */
export function OutroCard({ name, avatar, lines }: BrandCardProps) {
  return (
    <span className={styles.brandCard}>
      <span className={styles.outroCard}>
        <Avatar name={name} picture={avatar} size="10cqw" />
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
