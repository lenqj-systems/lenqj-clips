import type { ReactNode } from 'react'
import type { Picture as PictureData } from '../../domain/types'
import { Frame, Picture } from '../../ui/Picture'
import { Pill } from '../../ui/Pill'
import styles from './Premium.module.css'

interface BrandVideoProps {
  /** What the picture shows, for screen readers. */
  label: string
  picture: PictureData | undefined
  radius?: string
  /** The card in the middle: the player's intro, or their outro. */
  children: ReactNode
}

/** A Premium video as it opens or closes: the player's own card over their play, and no mark. */
export function BrandVideo({ label, picture, radius = 'var(--r-row)', children }: BrandVideoProps) {
  return (
    <div role="img" aria-label={label} className={styles.frame}>
      <Frame ratio="16 / 9" radius={radius}>
        {picture && <Picture picture={picture} alt="" />}
        <span className={styles.frameShade} />
        <span className={styles.center}>{children}</span>
        <Pill className={styles.frameTag}>1440p60</Pill>
      </Frame>
    </div>
  )
}
