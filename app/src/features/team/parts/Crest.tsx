import { cx } from '../../../ui/cx'
import styles from './parts.module.css'

interface CrestProps {
  tag: string
  size?: number
  /** The other team's mark. */
  them?: boolean
  className?: string
}

/** Its corner, from the scale: the bigger the mark, the rounder. */
const corner = (size: number) => (size > 72 ? 'var(--r-xl)' : size > 60 ? 'var(--r-lg)' : 'var(--r-md)')

/** A team's mark: its tag set large on bone. Decorative; the team's name is always next to it. */
export function Crest({ tag, size = 72, them = false, className }: CrestProps) {
  const scale = tag.length > 3 ? 0.26 : tag.length === 3 ? 0.33 : 0.42
  return (
    <span
      aria-hidden="true"
      className={cx(styles.crest, them && styles.crestThem, className)}
      style={{ width: size, height: size, fontSize: Math.round(size * scale), borderRadius: corner(size) }}
    >
      {tag}
    </span>
  )
}
