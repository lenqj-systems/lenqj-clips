import type { ReactNode } from 'react'
import { LONGEST_MONTAGE_NAME, MONTAGE_PLAYS, montageName, type Mix, type Music } from '../../../domain/studio'
import type { Play } from '../../../domain/types'
import { Chips } from '../../../ui/Chips'
import { Facts } from '../../../ui/Facts'
import { TextField } from '../../../ui/TextField'
import { useKeepFocus } from '../../../ui/useKeepFocus'
import { usePhone } from '../../../ui/useMediaQuery'
import { montageFacts } from '../montageFacts'
import styles from '../Studio.module.css'
import parts from './parts.module.css'
import { PickedPlays } from './PickedPlays'

interface MontagePanelProps {
  /** The plays picked so far, in the montage's order. */
  picked: readonly Play[]
  /** Under a play's title: the match it is from. */
  from: (play: Play) => string | undefined
  music: string
  /** What it can be cut to, if anything. */
  tracks: readonly Music[]
  /** The name as it is being typed: it is saved once the player is done with it. */
  name: string
  onName: (name: string) => void
  onChange: (change: Partial<Mix>) => void
  /** The next step. */
  children: ReactNode
}

/** The montage so far: its plays, its name, its music and the next step. Beside the plays on a computer, in a sheet on a phone. */
export function MontagePanel({ picked, from, music, tracks, name, onName, onChange, children }: MontagePanelProps) {
  const phone = usePhone()
  const [block, keepFocus] = useKeepFocus<HTMLDivElement>()
  const picks = picked.map((play) => play.id)

  const move = (index: number, step: number) => {
    const next = [...picks]
    next.splice(index + step, 0, ...next.splice(index, 1))
    onChange({ playIds: next })
  }

  return (
    <div ref={block} tabIndex={-1} className={parts.panelBody} onClickCapture={keepFocus}>
      {picked.length === 0 ? (
        <p className={parts.empty}>
          <strong>Pick {MONTAGE_PLAYS.min} or more plays</strong>
        </p>
      ) : (
        <PickedPlays plays={picked} from={from} onMove={move} onRemove={(id) => onChange({ playIds: picks.filter((pick) => pick !== id) })} />
      )}
      {picked.length >= MONTAGE_PLAYS.min && (
        <TextField
          label="Name"
          value={name}
          placeholder={montageName(picked)}
          maxLength={LONGEST_MONTAGE_NAME}
          autoComplete="off"
          enterKeyHint="done"
          onChange={(event) => onName(event.target.value)}
          onBlur={() => onChange({ title: name.trim() })}
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.currentTarget.blur()
          }}
        />
      )}
      {tracks.length > 0 && (
        <div>
          <p className={styles.groupName}>Music</p>
          <Chips
            label="Music"
            options={tracks.map((track) => ({ value: track.id, label: track.name }))}
            value={music}
            onChange={(next) => onChange({ music: next })}
            scroll={phone}
          />
        </div>
      )}
      {picked.length > 0 && <Facts facts={montageFacts(picked)} layout="ends" className={styles.summary} />}
      {children}
    </div>
  )
}
