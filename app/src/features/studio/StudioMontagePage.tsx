import { useState } from 'react'
import { useSessionState } from '../../app/session'
import { games } from '../../config/games'
import { useAdapter, useLibrary } from '../../data/hooks'
import { count, duration, known } from '../../domain/format'
import { matchTitle } from '../../domain/library'
import type { Drafts } from '../../domain/studio'
import type { Library, Play, Player } from '../../domain/types'
import { useFailed } from '../../parts/useFailed'
import { Button, ButtonLink, IconButton } from '../../ui/Button'
import { Chips, type ChipOption } from '../../ui/Chips'
import { cx } from '../../ui/cx'
import { Facts } from '../../ui/Facts'
import { Frame, Picture } from '../../ui/Picture'
import { Keyline } from '../../ui/Keyline'
import { Pill } from '../../ui/Pill'
import { Sheet } from '../../ui/Sheet'
import { usePhone } from '../../ui/useMediaQuery'
import { useViewer } from '../../viewer/context'
import { playItem } from '../../viewer/items'
import { useDrafts } from './hooks'
import { Dock } from './parts/Dock'
import { FreeCounter } from './parts/FreeCounter'
import parts from './parts/parts.module.css'
import { StudioNav } from './parts/StudioNav'
import styles from './Studio.module.css'
import { setupPath } from './videoRef'

const PAGE = 10
const ALL = 'all'

/** The Studio montage: pick plays in the order they should play, then set it up. */
export default function StudioMontagePage() {
  const { session } = useSessionState()
  const library = useLibrary()
  const drafts = useDrafts()
  if (!session) return null
  return (
    <div className="page">
      <header className={parts.head}>
        <div className={parts.headRow}>
          <h1 className="t-headline">Studio</h1>
          <FreeCounter />
        </div>
      </header>
      <StudioNav counts={{ montage: drafts.data?.mix.playIds.length || undefined }} />
      <p className={parts.intro}>Pick plays in the order you want them. We cut them to music.</p>
      {library.data && drafts.data && <Montage library={library.data} drafts={drafts.data} player={session.player} />}
    </div>
  )
}

function Montage({ library, drafts, player }: { library: Library; drafts: Drafts; player: Player }) {
  const adapter = useAdapter()
  const failed = useFailed()
  const viewer = useViewer()
  const phone = usePhone()
  const [kind, setKind] = useState(ALL)
  const [shown, setShown] = useState(PAGE)
  const [sheet, setSheet] = useState(false)

  const all = library.matches.flatMap((match) => match.playIds.map((id) => library.plays[id]).filter((play): play is Play => play !== undefined))
  const matchOf = (play: Play) => library.matches.find((m) => m.id === play.matchId)
  const picks = drafts.mix.playIds
  const music = drafts.mix.music
  const picked = picks.map((id) => library.plays[id]).filter((play): play is Play => play !== undefined)
  const length = picked.reduce((sum, play) => sum + play.durationSec, 0)

  const kinds: ChipOption<string>[] = [{ value: ALL, label: 'All', count: all.length }]
  for (const game of games.list()) {
    for (const definition of game.playKinds.list()) {
      const found = all.filter((play) => play.gameId === game.id && play.kinds.includes(definition.id)).length
      if (found) kinds.push({ value: definition.id, label: definition.plural, count: found })
    }
  }
  const filtered = all.filter((play) => kind === ALL || play.kinds.includes(kind))

  const save = (playIds: readonly string[], nextMusic = music) =>
    adapter.studio.setMix(playIds, nextMusic).catch(failed('That didn’t save. Try again.'))
  const toggle = (id: string) => void save(picks.includes(id) ? picks.filter((p) => p !== id) : [...picks, id])
  const move = (index: number, step: number) => {
    const next = [...picks]
    const [item] = next.splice(index, 1)
    if (item === undefined) return
    next.splice(index + step, 0, item)
    void save(next)
  }
  const from = (play: Play) => {
    const match = matchOf(play)
    return match ? matchTitle(match) : undefined
  }
  const watch = (index: number) =>
    viewer.open(
      filtered.map((play) => playItem(play, matchOf(play), player)),
      index,
    )

  const summary = picked.length > 0 ? [count(picked.length, 'play'), duration(length)] : ['No plays yet']
  const next =
    picked.length >= 2 ? (
      <ButtonLink to={setupPath({ kind: 'mix' })} variant="next" size="lg" block iconEnd="arrow">
        Next
      </ButtonLink>
    ) : (
      <Button variant="next" size="lg" block disabled iconEnd="arrow">
        Next
      </Button>
    )

  const list = (
    <>
      {picked.length === 0 ? (
        <p className={parts.empty}>
          <strong>Pick 2 or more plays</strong>
          They play in the order you pick them.
        </p>
      ) : (
        <ol className={styles.slots} aria-label="Your montage">
          {picked.map((play, i) => (
            <li key={play.id} className={parts.row}>
              <span className={parts.num}>{i + 1}</span>
              <span className={parts.thumb}>
                <Frame ratio="16 / 9" radius={6}>
                  <Picture picture={play.picture} alt="" />
                </Frame>
              </span>
              <span className={parts.rowText}>
                <span className={parts.rowTitle}>{play.title}</span>
                <Facts facts={known(play.tag, from(play))} className={parts.rowFacts} />
              </span>
              <span className={styles.rowButtons}>
                <IconButton icon="up" label={`Move ${play.title} up`} className={styles.smallIcon} iconSize={16} disabled={i === 0} onClick={() => move(i, -1)} />
                <IconButton
                  icon="down"
                  label={`Move ${play.title} down`}
                  className={styles.smallIcon}
                  iconSize={16}
                  disabled={i === picked.length - 1}
                  onClick={() => move(i, 1)}
                />
                <IconButton icon="x" label={`Remove ${play.title}`} className={styles.smallIcon} iconSize={16} onClick={() => toggle(play.id)} />
              </span>
            </li>
          ))}
        </ol>
      )}
      <div>
        <p className={styles.groupName}>Music</p>
        <Chips
          label="Music"
          options={drafts.music.map((m) => ({ value: m.id, label: m.name }))}
          value={music}
          onChange={(value) => void save(picks, value)}
          scroll={phone}
        />
      </div>
    </>
  )

  return (
    <div className={cx(styles.split, styles.splitPick)}>
      <div className={styles.main}>
        <div className={styles.filters}>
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
        </div>
        <ul className={styles.pickGrid} aria-label="Plays">
          {filtered.slice(0, shown).map((play, index) => {
            const at = picks.indexOf(play.id)
            const on = at >= 0
            return (
              <li key={play.id} className={styles.pickCard}>
                <button
                  type="button"
                  className={styles.pickButton}
                  aria-pressed={on}
                  aria-label={on ? `${play.title}, number ${at + 1} in your montage` : `Add ${play.title} to your montage`}
                  onClick={() => toggle(play.id)}
                >
                  <span className={styles.pickFrame}>
                    <Keyline>
                      <Frame ratio="9 / 16" radius="var(--r-lg)">
                        <Picture picture={play.picture} alt="" />
                        <span className={styles.cardShade} aria-hidden="true" />
                        <span className={styles.pickPills}>
                          <Pill>{play.tag}</Pill>
                          <Pill numeric>{duration(play.durationSec)}</Pill>
                        </span>
                      </Frame>
                    </Keyline>
                    <span className={styles.pickCheck} aria-hidden="true">
                      {on ? at + 1 : ''}
                    </span>
                  </span>
                  <span className={styles.pickText}>
                    <span className={styles.pickTitle}>{play.title}</span>
                    <span className={parts.rowMeta}>{from(play)}</span>
                  </span>
                </button>
                <IconButton icon="play" label={`Watch ${play.title}`} className={`${styles.pickWatch} ${styles.smallIcon}`} iconSize={14} onClick={() => watch(index)} />
              </li>
            )
          })}
        </ul>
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
                <Facts facts={summary} className={styles.dockFacts} />
              </Button>
              <span className={styles.dockNext}>{next}</span>
            </div>
          </Dock>
          <Sheet open={sheet} onClose={() => setSheet(false)} title="Your montage">
            <div className={styles.groups}>{list}</div>
          </Sheet>
        </>
      ) : (
        <aside className={styles.aside} aria-label="Your montage">
          <section className={parts.panel}>
            <div className={parts.panelHead}>
              <h2 className={parts.panelTitle}>Your montage</h2>
              {picked.length > 0 && (
                <button type="button" className={parts.textButton} onClick={() => void save([])}>
                  Clear
                </button>
              )}
            </div>
            {list}
            <Facts facts={summary} layout="ends" className={styles.summary} />
            {next}
          </section>
        </aside>
      )}
    </div>
  )
}
