import type { ReactNode } from 'react'
import { BackLink, type Back } from './BackLink'
import { cx } from './cx'
import styles from './PageHead.module.css'
import { WholeScore } from './WholeScore'

interface PageHeadProps {
  title: ReactNode
  /** Where the page belongs, above the title: "‹ Studio". */
  back?: Back | undefined
  /** Who the page is about: their portrait, the team's crest. 72px, 56 on a phone. */
  mark?: ReactNode
  /** Beside the title: a match's Win or Loss. */
  tag?: ReactNode
  /** Under the title: one line, or its facts. */
  children?: ReactNode
  /** At the far end: a search, an invite, what is left this month. */
  aside?: ReactNode
  /** On a phone the end part goes under the title, as wide as the page. */
  asideUnder?: boolean
  className?: string | undefined
}

/**
 * The top of a page. Its row has one height on every page, whatever is in it, so the tabs under it
 * stay where they are when the player moves around.
 */
export function PageHead({ title, back, mark, tag, children, aside, asideUnder = false, className }: PageHeadProps) {
  return (
    <header className={cx(styles.head, back?.to && styles.within, mark !== undefined && styles.marked, className)}>
      {back && <BackLink {...back} />}
      <div className={cx(styles.row, asideUnder && styles.under)}>
        <div className={styles.start}>
          {mark}
          <div className={styles.text}>
            <div className={styles.titleRow}>
              <h1 className={cx('t-headline', styles.title)}>
                <WholeScore>{title}</WholeScore>
              </h1>
              {tag}
            </div>
            {children && <div className={styles.line}>{children}</div>}
          </div>
        </div>
        {aside && <div className={styles.aside}>{aside}</div>}
      </div>
    </header>
  )
}
