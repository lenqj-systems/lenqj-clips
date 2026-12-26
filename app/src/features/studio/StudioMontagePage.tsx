import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { pathTo } from '../../app/features'
import { useSessionState } from '../../app/session'
import { games } from '../../config/games'
import { offered } from '../../config/site'
import { together, useAdapter, useLibrary } from '../../data/hooks'
import { matchTitle, playsOf } from '../../domain/library'
import { MONTAGE_PLAYS, montageName, type Drafts, type Mix } from '../../domain/studio'
import type { Library, Play, Player } from '../../domain/types'
import { DidNotLoad } from '../../parts/DidNotLoad'
import { FirstDemo } from '../../parts/FirstDemo'
import { useFailed } from '../../parts/useFailed'
import { Button, ButtonLink, IconButton } from '../../ui/Button'
import { CardGrid } from '../../ui/CardGrid'
import { Chips, type ChipOption } from '../../ui/Chips'
import { cx } from '../../ui/cx'
import { Dock } from '../../ui/Dock'
import { Facts } from '../../ui/Facts'
import { useNotice } from '../../ui/notice'
import { PlayFace } from '../../ui/PlayFace'
import { Sheet } from '../../ui/Sheet'
import { usePhone } from '../../ui/useMediaQuery'
import { useViewer } from '../../viewer/context'
import { playItem } from '../../viewer/items'
import { useDrafts } from './hooks'
import { montageFacts } from './montageFacts'
import { MontagePanel } from './parts/MontagePanel'
import parts from './parts/parts.module.css'
import { StudioFrame } from './parts/StudioFrame'
import styles from './Studio.module.css'
import { setupPath } from './videoRef'

const PAGE = 10
const ALL = 'all'

/** A new montage: pick plays in the order they should play, and name it if you like. */
export default function StudioMontagePage() {
  const { session } = useSessionState()
  const library = useLibrary()
  const drafts = useDrafts()
  if (!session) return null
  const asked = together(library, drafts)
  const nothing = library.data !== undefined && Object.keys(library.data.plays).length === 0
  const intro = offered('looks') ? 'Pick plays in the order you want them. We cut them to music.' : 'Pick plays in the order you want them'
  return (
    <StudioFrame intro={nothing ? undefined : intro}>
      {asked.error !== undefined && <DidNotLoad what="Your plays" retry={asked.retry} />}
      {nothing ? (
        <FirstDemo line="We cut your plays, you put them together" />
      ) : (
        library.data && drafts.data && <Maker library={library.data} drafts={drafts.data} player={session.player} />
      )}
    </StudioFrame>
  )
}

function Maker({ library, drafts, player }: { library: Library; drafts: Drafts; player: Player }) {
  const adapter = useAdapter()
  const navigate = useNavigate()
  const notice = useNotice()
  const failed = useFailed()
  const viewer = useViewer()
  const phone = usePhone()
  const [kind, setKind] = useState(ALL)
  const [shown, setShown] = useState(PAGE)
  const [sheet, setSheet] = useState(false)
  const [starting, setStarting] = useState(false)

  const { mix } = drafts
  const all = library.matches.flatMap((match) => playsOf(match, library.plays))
  const matchOf = (play: Play) => library.matches.find((match) => match.id === play.matchId)
  const picked = playsOf(mix, library.plays)
  const picks = picked.map((play) => play.id)
  const enough = picked.length >= MONTAGE_PLAYS.min
  // The name its plays give it is no name of its own: with other plays it would be another.
  const [name, setName] = useState(() => (mix.title === montageName(picked) ? '' : mix.title))

  const kinds: ChipOption<string>[] = [{ value: ALL, label: 'All', count: all.length }]
  for (const game of games.list()) {
    for (const definition of game.playKinds.list()) {
      const found = all.filter((play) => play.gameId === game.id && play.kinds.includes(definition.id)).length
      if (found) kinds.push({ value: definition.id, label: definition.plural, count: found })
    }
  }
  const filtered = all.filter((play) => kind === ALL || play.kinds.includes(kind))

  const from = (play: Play) => {
    const match = matchOf(play)
    return match && matchTitle(match)
  }
  const watch = (index: number) =>
    viewer.open(
      filtered.map((play) => playItem(play, matchOf(play), player)),
      index,
    )

  const save = (change: Partial<Mix>) => adapter.studio.setMix({ ...mix, ...change }).catch(failed('That didn’t save. Try again.'))
  const toggle = (id: string) => {
    if (picks.includes(id)) void save({ playIds: picks.filter((pick) => pick !== id) })
    else if (picks.length < MONTAGE_PLAYS.max) void save({ playIds: [...picks, id] })
    else notice(`A montage holds ${MONTAGE_PLAYS.max} plays`)
  }
  const clear = () => {
    setName('')
    return save({ playIds: [], title: '' })
  }
  const make = async () => {
    setStarting(true)
    try {
      await adapter.studio.makeMontage(picks, name.trim() || undefined)
    } catch (error) {
      setStarting(false)
      failed('That didn’t start. Try again.')(error)
      return
    }
    await clear()
    void navigate(pathTo('studio-montages') ?? '/')
  }

  // Where a video can be given a look, that comes before it is made.
  const next = !offered('looks') ? (
    <Button variant="next" block disabled={!enough || starting} onClick={() => void make()}>
      Make the montage
    </Button>
  ) : enough ? (
    <ButtonLink to={setupPath({ kind: 'mix' })} variant="next" block iconEnd="arrow">
      Next
    </ButtonLink>
  ) : (
    <Button variant="next" block disabled iconEnd="arrow">
      Next
    </Button>
  )
  const clearButton = picked.length > 0 && (
    <button type="button" className={parts.textButton} onClick={() => void clear()}>
      Clear
    </button>
  )
  const panel = (
    <MontagePanel picked={picked} from={from} music={mix.music} tracks={drafts.music} name={name} onName={setName} onChange={(change) => void save(change)}>
      {next}
    </MontagePanel>
  )

  return (
    <div className={cx(styles.split, styles.splitPick)}>
      <div className={styles.main}>
        <Chips
          label="Kind of play"
          options={kinds}
          value={kind}
          onChange={(value) => {
            setKind(value)
            setShown(PAGE)
          }}
          scroll={phone}
        />
        <CardGrid label="Plays" fit={144} phone={2}>
          {filtered.slice(0, shown).map((play, index) => {
            const at = picks.indexOf(play.id)
            const on = at >= 0
            return (
              <div key={play.id} className={styles.pickCard}>
                <button
                  type="button"
                  className={styles.pickButton}
                  aria-pressed={on}
                  aria-label={on ? `${play.title}, number ${at + 1} in your montage` : `Add ${play.title} to your montage`}
                  onClick={() => toggle(play.id)}
                >
                  <PlayFace play={play} className={styles.pickFace}>
                    <span className={styles.pickCheck} aria-hidden="true">
                      {on ? at + 1 : ''}
                    </span>
                  </PlayFace>
                  <span className={styles.pickTitle}>{play.title}</span>
                  <span className={cx(parts.rowMeta, styles.pickMeta)}>{from(play)}</span>
                </button>
                <IconButton icon="play" label={`Watch ${play.title}`} className={styles.pickWatch} size="sm" onClick={() => watch(index)} />
              </div>
            )
          })}
        </CardGrid>
        {shown < filtered.length && (
          <Button variant="tonal" className={styles.more} onClick={() => setShown((n) => n + PAGE)}>
            Show more
          </Button>
        )}
      </div>

      {phone ? (
        <>
          <Dock label="Your montage">
            <div className={parts.makeRow}>
              <Button variant="tonal" onClick={() => setSheet(true)} aria-haspopup="dialog">
                <Facts facts={picked.length > 0 ? montageFacts(picked) : ['No plays yet']} className={styles.dockFacts} />
              </Button>
              <span className={styles.dockNext}>{next}</span>
            </div>
          </Dock>
          <Sheet open={sheet} onClose={() => setSheet(false)} title="Your montage" aside={clearButton}>
            {panel}
          </Sheet>
        </>
      ) : (
        <aside className={styles.aside} aria-label="Your montage">
          <section className={parts.panel}>
            <div className={parts.panelHead}>
              <h2 className={parts.panelTitle}>Your montage</h2>
              {clearButton}
            </div>
            {panel}
          </section>
        </aside>
      )}
    </div>
  )
}
