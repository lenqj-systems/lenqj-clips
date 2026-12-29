import type { ReactNode } from 'react'
import type { Picture as PictureData } from '../domain/types'
import { cx } from './cx'
import { Icon } from './Icon'
import { Frame, Picture } from './Picture'
import { Progress } from './Progress'
import { Section } from './Section'
import styles from './WorkRows.module.css'

/** Where something on its way is: what is happening, how far it is, and a bar if something moves. */
export interface WorkState {
  line: string
  /** At the line's far end: "64%", "Round 14 of 19". */
  figure?: string
  /** 0 to 1, or 'busy' while nobody can tell how far it is. Left out when nothing moves. */
  progress?: number | 'busy'
  /** The player has to do something about it: a warning mark stands before the line. */
  trouble?: boolean
}

interface WorkRowsProps {
  states: readonly WorkState[]
  /** What the player can do meanwhile. Said only while something is on its way without them. */
  meanwhile?: string | undefined
  /** One <WorkRow> each. */
  children: ReactNode
}

/** What is on its way, a row each: demos in My plays, montages in Studio. */
export function WorkRows({ states, meanwhile, children }: WorkRowsProps) {
  const moving = states.some((state) => !state.trouble)
  return (
    <Section
      title={moving ? 'In progress' : 'Needs you'}
      count={states.length}
      size="small"
      aside={moving && meanwhile && <p className={styles.meanwhile}>{meanwhile}</p>}
    >
      <ul className={styles.rows}>{children}</ul>
    </Section>
  )
}

/** Where one thing is, in a line: over its bar while something moves. */
export function WorkLine({ state }: { state: WorkState }) {
  if (state.progress !== undefined) return <Progress label={state.line} figure={state.figure} value={state.progress} />
  return (
    <span className={cx(styles.line, state.trouble && styles.trouble)}>
      {state.trouble && <Icon name="warn" />}
      {state.line}
    </span>
  )
}

interface WorkRowProps {
  name: string
  /** Under the name: where it comes from, how big it is. */
  detail: string
  /** Of what it is about. A file shows its icon until there is one. */
  picture?: PictureData | undefined
  state: WorkState
  /** Its buttons, small. */
  children?: ReactNode
}

export function WorkRow({ name, detail, picture, state, children }: WorkRowProps) {
  return (
    <li className={styles.row}>
      <span className={styles.thumb}>
        {picture ? (
          <Frame ratio="16 / 9" radius="var(--r-sm)">
            <Picture picture={picture} alt="" />
          </Frame>
        ) : (
          <span className={styles.file}>
            <Icon name="file" />
          </span>
        )}
      </span>
      <span className={styles.text}>
        <span className={picture ? styles.name : styles.fileName}>{name}</span>
        <span className={styles.detail}>{detail}</span>
      </span>
      <span className={styles.state}>
        <WorkLine state={state} />
      </span>
      <span className={styles.actions}>{children}</span>
    </li>
  )
}
