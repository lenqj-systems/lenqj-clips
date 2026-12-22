import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { pathTo } from '../../app/features'
import { usePageTitle } from '../../app/usePageTitle'
import { useSessionState } from '../../app/session'
import { useAdapter, useLibrary } from '../../data/hooks'
import { amount, count, duration, known } from '../../domain/format'
import { matchTitle } from '../../domain/library'
import { type Edit, emptySlots, shortfallLine } from '../../domain/studio'
import type { Library, Play } from '../../domain/types'
import { useFailed } from '../../parts/useFailed'
import { Button, IconButton } from '../../ui/Button'
import { Facts } from '../../ui/Facts'
import { Keyline } from '../../ui/Keyline'
import { LowerThird } from '../../ui/LowerThird'
import { Frame, Picture } from '../../ui/Picture'
import { Pill } from '../../ui/Pill'
import { usePhone } from '../../ui/useMediaQuery'
import { useViewer } from '../../viewer/context'
import { playItem } from '../../viewer/items'
import { useEdits, useVideo } from './hooks'
import { BackLink } from './parts/BackLink'
import { Dock } from './parts/Dock'
import { MakeArea } from './parts/MakeArea'
import parts from './parts/parts.module.css'
import { Waveform } from './parts/Waveform'
import styles from './Studio.module.css'
import { setupPath } from './videoRef'

/** An edit: a track cut to music and filled with the player's plays; any play can be swapped. */
export default function StudioEditPage() {
  const { editId = '' } = useParams()
  const edits = useEdits()
  const library = useLibrary()
  const edit = edits.data?.find((e) => e.id === editId)
  usePageTitle(edit?.name)

  if (edits.data && !edit) {
    return (
      <div className="page">
        <header className={parts.head}>
          <BackLink to={pathTo('studio')} label="Studio" />
          <h1 className="t-headline">No edit here</h1>
          <p className="soft">It may have been taken down.</p>
        </header>
      </div>
    )
  }
  if (!edit || !library.data) return null
  return <EditView edit={edit} library={library.data} />
}

function EditView({ edit, library }: { edit: Edit; library: Library }) {
  const { session } = useSessionState()
  const adapter = useAdapter()
  const failed = useFailed()
  const viewer = useViewer()
  const phone = usePhone()
  const ref = { kind: 'edit', editId: edit.id } as const
  const video = useVideo(ref)
  const [selected, setSelected] = useState(0)
  const [swapped, setSwapped] = useState(false)

  if (!session) return null
  const player = session.player
  const missing = emptySlots(edit)
  const filled = edit.slots.length - missing
  const playOf = (id: string | undefined): Play | undefined => (id ? library.plays[id] : undefined)
  const matchOf = (play: Play) => library.matches.find((m) => m.id === play.matchId)
  /** Why the play has its spot, and where it is from: "Ace", "Inferno 13–7". */
  const spotFacts = (label: string | false, play: Play) => {
    const match = matchOf(play)
    return known(label, match && matchTitle(match))
  }
  const current = edit.slots[selected]
  const currentPlay = playOf(current?.playId)
  const hint = shortfallLine(edit)

  const swap = (slot: number) => {
    const wasMade = Boolean(video.data?.made)
    adapter.studio.swapEditPlay(edit.id, slot).then(
      () => setSwapped(wasMade),
      failed('That didn’t swap. Try again.'),
    )
  }

  const watch = () => {
    const plays = edit.slots.map((slot) => playOf(slot.playId)).filter((play): play is Play => play !== undefined)
    if (plays.length === 0) return
    const start = Math.max(0, plays.findIndex((play) => play.id === currentPlay?.id))
    viewer.open(
      plays.map((play) => playItem(play, matchOf(play), player)),
      start,
    )
  }

  const make = video.data && (
    <MakeArea
      video={video.data}
      makeLabel="Make this edit"
      againLabel="Make it again"
      makingLabel="Making your edit"
      readyNote="Your edit is ready."
      blocked={missing > 0 ? `${count(missing, 'play', 'plays')} short` : undefined}
      extra={
        <Link to={setupPath(ref)} className={`${parts.textButton} ${parts.alignCenter}`}>
          Change the look
        </Link>
      }
    />
  )

  return (
    <div className="page">
      <header className={parts.head}>
        <BackLink to={pathTo('studio')} label="Studio" />
        <h1 className="t-headline">{edit.name}</h1>
        <Facts facts={[edit.genre, [String(edit.bpm), 'BPM'], amount(edit.slots.length, 'play')]} className={parts.headFacts} />
      </header>

      <div className={styles.split}>
        <div className={styles.main}>
          <div className={styles.preview}>
            <Keyline best={currentPlay?.best}>
              <Frame ratio="16 / 9" radius={11}>
                {currentPlay ? (
                  <>
                    <Picture picture={currentPlay.picture} alt="" eager />
                    <Pill numeric className={styles.previewTime}>
                      {duration(currentPlay.durationSec)}
                    </Pill>
                    <LowerThird
                      className={styles.previewThird}
                      name={player.name}
                      avatar={player.avatar}
                      title={currentPlay.title}
                      facts={spotFacts(current?.label ?? '', currentPlay)}
                      size={phone ? 'md' : 'lg'}
                    />
                  </>
                ) : (
                  <span className={styles.previewEmpty}>
                    <strong>Nothing for this spot yet</strong>
                    {hint && <span className="soft">{hint}</span>}
                  </span>
                )}
              </Frame>
            </Keyline>
          </div>
          <div className={styles.player}>
            <IconButton icon="play" label="Watch the plays" className={styles.playButton} onClick={watch} disabled={filled === 0} />
            <Waveform
              wave={edit.wave}
              marks={edit.slots.map((slot, i) => {
                const play = playOf(slot.playId)
                return { filled: Boolean(play), label: `Spot ${i + 1}: ${play ? play.title : 'empty'}` }
              })}
              selected={selected}
              onSelect={setSelected}
            />
            <span className="num muted">{duration(edit.lengthSec)}</span>
          </div>
        </div>

        <aside className={styles.aside} aria-label="Your plays">
          <section className={parts.panel}>
            <div className={parts.panelHead}>
              <h2 className={parts.panelTitle}>Your plays</h2>
              <span className="num muted">
                {filled} of {edit.slots.length}
              </span>
            </div>
            <ol className={styles.slots}>
              {edit.slots.map((slot, i) => {
                const play = playOf(slot.playId)
                const noun = slot.noun[0]
                return (
                  <li key={i} className={styles.slotRow} data-on={i === selected}>
                    <button
                      type="button"
                      className={styles.slotPick}
                      aria-pressed={i === selected}
                      aria-label={`Spot ${i + 1}: ${play ? play.title : 'nothing yet'}`}
                      onClick={() => setSelected(i)}
                    >
                      <span className={parts.num}>{String(i + 1).padStart(2, '0')}</span>
                      {play ? (
                        <>
                          <span className={parts.thumb}>
                            <Frame ratio="16 / 9" radius={6}>
                              <Picture picture={play.picture} alt="" />
                            </Frame>
                          </span>
                          <span className={parts.rowText}>
                            <span className={parts.rowTitle}>{play.title}</span>
                            <Facts facts={spotFacts(!phone && slot.label, play)} className={parts.rowFacts} />
                          </span>
                        </>
                      ) : (
                        <span className={parts.rowText}>
                          <span className={parts.rowTitle}>Nothing for this spot yet</span>
                          <span className={parts.rowMeta}>Needs {/^[aeiou]/i.test(noun) ? 'an' : 'a'} {noun}</span>
                        </span>
                      )}
                    </button>
                    {play && (
                      <Button
                        variant="tonal"
                        size="sm"
                        icon={phone ? undefined : 'swap'}
                        disabled={!slot.swappable}
                        aria-label={`Swap ${play.title} for another ${noun}`}
                        onClick={() => swap(i)}
                      >
                        Swap
                      </Button>
                    )}
                  </li>
                )
              })}
            </ol>
            {hint && <p className={parts.note}>{hint}</p>}
            {!phone && make}
            <p role="status" className={parts.note}>
              {swapped && video.data?.job.state !== 'making' && !video.data?.made ? 'Swapped. Make it again to update the video.' : ''}
            </p>
          </section>
        </aside>
      </div>
      {phone && make && <Dock label="Make this edit">{make}</Dock>}
    </div>
  )
}
