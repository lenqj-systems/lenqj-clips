import { Link } from 'react-router-dom'
import { duration, said, type Fact } from '../domain/format'
import type { Picture as PictureData } from '../domain/types'
import { cx } from './cx'
import { Facts } from './Facts'
import { Keyline } from './Keyline'
import { Pill } from './Pill'
import { Frame, Picture } from './Picture'
import styles from './VideoRow.module.css'
import { WholeScore } from './WholeScore'

interface VideoRowProps {
  title: string
  /** Who made it, for screen readers, where the page does not say so itself. */
  by?: string
  /** Under the title: "31K views" and "4 days ago". */
  facts: readonly Fact[]
  picture: PictureData
  durationSec: number
  /** The player's own: the keyline on the thumbnail. */
  own?: boolean
  /** `lg` where the videos are what the page is for. */
  size?: 'md' | 'lg'
  className?: string
}

/** Somewhere to go, or something to do here. */
type Press = { to: string } | { onOpen: () => void }

/** A video as a row: a 16:9 thumbnail with its length, the title over one line. */
export function VideoRow({ title, by, facts, picture, durationSec, own = false, size = 'md', className, ...press }: VideoRowProps & Press) {
  const length = duration(durationSec)
  const thumb = (
    <Frame ratio="16 / 9" radius={own ? undefined : 'var(--r-md)'}>
      <Picture picture={picture} alt="" />
      <Pill className={styles.length}>
        {length}
      </Pill>
    </Frame>
  )
  const row = {
    className: cx(styles.row, size === 'lg' && styles.lg, className),
    'aria-label': `Watch ${title}${own ? ', yours' : by ? ` by ${by}` : ''}, ${said([...facts, length])}`,
    children: (
      <>
        {own ? <Keyline thin>{thumb}</Keyline> : thumb}
        <span className={styles.text}>
          <span className={styles.title}>
            <WholeScore>{title}</WholeScore>
          </span>
          <Facts facts={facts} className={styles.meta} />
        </span>
      </>
    ),
  }
  return 'to' in press ? <Link to={press.to} {...row} /> : <button type="button" onClick={press.onOpen} {...row} />
}
