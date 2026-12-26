import { useLayoutEffect, useRef } from 'react'
import type { Play } from '../../../domain/types'
import { IconButton } from '../../../ui/Button'
import { Frame, Picture } from '../../../ui/Picture'
import styles from './PickedPlays.module.css'

interface PickedPlaysProps {
  plays: readonly Play[]
  /** Under a play's title: the match it is from. */
  from: (play: Play) => string | undefined
  onMove: (index: number, step: 1 | -1) => void
  onRemove: (id: string) => void
}

/** A row's buttons, in their order. */
const BUTTONS = ['up', 'down', 'remove'] as const

/** What goes into the montage, in its order. Each play can move up or down, or leave. */
export function PickedPlays({ plays, from, onMove, onRemove }: PickedPlaysProps) {
  const list = useRef<HTMLOListElement>(null)
  // A press takes its own button away or turns it off, so the focus is told where to go once the list has changed.
  const next = useRef<{ row: number; button: (typeof BUTTONS)[number] }>(undefined)
  const order = plays.map((play) => play.id).join()
  useLayoutEffect(() => {
    const to = next.current
    next.current = undefined
    const rows = list.current?.children
    if (!to || !rows) return
    const buttons = Array.from(rows[Math.min(to.row, rows.length - 1)]?.querySelectorAll('button') ?? [])
    const wanted = buttons[BUTTONS.indexOf(to.button)]
    // At either end a play can only go the other way.
    ;(wanted?.disabled ? buttons.find((button) => !button.disabled) : wanted)?.focus({ preventScroll: true })
  }, [order])

  const move = (index: number, step: 1 | -1) => {
    next.current = { row: index + step, button: step < 0 ? 'up' : 'down' }
    onMove(index, step)
  }
  const remove = (index: number, id: string) => {
    next.current = { row: index, button: 'remove' }
    onRemove(id)
  }

  return (
    <ol ref={list} className={styles.list} aria-label="Your montage">
      {plays.map((play, i) => (
        <li key={play.id} className={styles.row}>
          <span className={styles.number}>{i + 1}</span>
          <span className={styles.thumb}>
            <Frame ratio="16 / 9" radius="var(--r-xs)">
              <Picture picture={play.picture} alt="" />
            </Frame>
          </span>
          <span className={styles.text}>
            <span className={styles.title}>{play.title}</span>
            <span className={styles.from}>{from(play)}</span>
          </span>
          <span className={styles.buttons}>
            <IconButton icon="up" label={`Move ${play.title} up`} size="sm" disabled={i === 0} onClick={() => move(i, -1)} />
            <IconButton icon="down" label={`Move ${play.title} down`} size="sm" disabled={i === plays.length - 1} onClick={() => move(i, 1)} />
            <IconButton icon="x" label={`Remove ${play.title}`} size="sm" onClick={() => remove(i, play.id)} />
          </span>
        </li>
      ))}
    </ol>
  )
}
