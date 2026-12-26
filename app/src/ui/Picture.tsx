import { useState, type CSSProperties, type ReactNode } from 'react'
import type { Picture as PictureData } from '../domain/types'
import { cx } from './cx'
import styles from './Picture.module.css'

interface FrameProps {
  /** CSS aspect ratio: "16 / 9", "9 / 16". Left out, the frame fills the box it is in. */
  ratio?: string
  /** Inside a keyline it follows the line's own corner when left out. */
  radius?: number | string | undefined
  className?: string | undefined
  style?: CSSProperties
  children: ReactNode
}

/** A rounded box of a fixed shape that clips what is in it: a picture and the marks on it. */
export function Frame({ ratio, radius = 'var(--frame-radius, var(--r-md))', className, style, children }: FrameProps) {
  return (
    <span className={cx(styles.frame, className)} style={{ aspectRatio: ratio, borderRadius: radius, ...style }}>
      {children}
    </span>
  )
}

interface PictureProps {
  picture: PictureData
  /** Overrides the picture's own description; pass "" when a caption next to it already says it. */
  alt?: string
  /** Load at once: for the first screen. */
  eager?: boolean
  /** Shown in its place when it does not load. Left out, only its dark ground stays. */
  instead?: ReactNode
  className?: string
}

/** A real game frame, filling the frame it sits in, cropped around its focus. */
export function Picture({ picture, alt, eager = false, instead, className }: PictureProps) {
  const [broken, setBroken] = useState<string>()
  const focus = picture.focus ?? '50% 50%'
  const zoom = picture.zoom ?? 1
  const words = alt ?? picture.alt ?? ''
  if (broken === picture.src) {
    return instead ?? <span className={cx(styles.img, className)} {...(words ? { role: 'img', 'aria-label': words } : {})} />
  }
  return (
    <img
      src={picture.src}
      alt={words}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      draggable={false}
      onError={() => setBroken(picture.src)}
      className={cx(styles.img, className)}
      style={{ objectPosition: focus, ...(zoom !== 1 ? { transform: `scale(${zoom})`, transformOrigin: focus } : {}) }}
    />
  )
}

interface AvatarProps {
  name: string
  picture?: PictureData | undefined
  /** In px, or a length: "11cqw" for one drawn in a picture. */
  size?: number | string
  radius?: number | string
  className?: string
}

/** A player's portrait, or their initial when they have none. Decorative: their name is always next to it. */
export function Avatar({ name, picture, size = 32, radius = '50%', className }: AvatarProps) {
  const initial = name.slice(0, 1).toUpperCase()
  return (
    <span
      aria-hidden="true"
      className={cx(styles.avatar, className)}
      style={{ width: size, height: size, borderRadius: radius, fontSize: typeof size === 'number' ? Math.round(size * 0.44) : `calc(${size} * 0.44)` }}
    >
      {picture ? <Picture picture={{ ...picture, focus: picture.focus ?? '50% 22%' }} alt="" instead={initial} /> : initial}
    </span>
  )
}
