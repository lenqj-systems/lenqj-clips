import { useId, type ReactNode } from 'react'
import { cx } from './cx'
import styles from './Section.module.css'

interface SectionProps {
  /** The anchor the navigation jumps to. */
  id?: string
  title: string
  /** A number after the title, quieter: "In progress 3". */
  count?: number
  /** Controls on the heading's right: chips, a link. */
  aside?: ReactNode
  /** The title's size: `title` for a page's sections, `small` inside a panel. */
  size?: 'title' | 'small'
  className?: string
  children: ReactNode
}

/** A titled part of a page. The title is the section's name for screen readers too. */
export function Section({ id, title, count, aside, size = 'title', className, children }: SectionProps) {
  const headingId = useId()
  return (
    <section id={id} aria-labelledby={headingId} className={cx(styles.section, className)}>
      <div className={styles.head}>
        <h2 id={headingId} className={cx(styles.title, size === 'title' ? 't-title' : 't-title-sm')}>
          {title}
          {count !== undefined && (
            <>
              {' '}
              <span className={cx(styles.count, 'num')}>{count}</span>
            </>
          )}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  )
}
