import { useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { pathTo } from '../../app/features'
import { useSessionState } from '../../app/session'
import { offered } from '../../config/site'
import { useLibrary } from '../../data/hooks'
import { count, duration } from '../../domain/format'
import { matchTitle, whereAndWhen } from '../../domain/library'
import { outcomeOf, type Outcome } from '../../domain/outcome'
import { type Edit, emptySlots } from '../../domain/studio'
import type { Library, Match } from '../../domain/types'
import { DidNotLoad } from '../../parts/DidNotLoad'
import { Button } from '../../ui/Button'
import { Facts } from '../../ui/Facts'
import { Frame, Picture } from '../../ui/Picture'
import { Pill } from '../../ui/Pill'
import { useDrafts, useEdits } from './hooks'
import { StudioFrame } from './parts/StudioFrame'
import styles from './Studio.module.css'

const MATCHES_SHOWN = 8

/** Studio's own address: the edits, or a match's kills. A build without them opens on a new montage. */
export default function StudioPage() {
  if (!offered('edits')) return <Navigate to={pathTo('studio-montage') ?? '/'} replace />
  return <EditsAndMatches />
}

function EditsAndMatches() {
  const { session } = useSessionState()
  const [params] = useSearchParams()
  const edits = useEdits()
  const drafts = useDrafts()
  const library = useLibrary()
  const tab = params.get('tab') === 'match' ? 'match' : 'edits'

  if (!session) return null

  if (tab === 'match') {
    return (
      <StudioFrame intro="Pick any kills from one match. We cut them in order.">
        {library.error !== undefined && !library.data && <DidNotLoad what="Your matches" retry={library.retry} />}
        {library.data && <MatchCards library={library.data} picked={drafts.data?.cuts ?? {}} />}
      </StudioFrame>
    )
  }
  return (
    <StudioFrame intro="Pick a track. We fill it with your plays.">
      {edits.error !== undefined && !edits.data && <DidNotLoad what="Your edits" retry={edits.retry} />}
      {edits.data && (
        <ul className={styles.grid} aria-label="Edits">
          {edits.data.map((edit) => (
            <li key={edit.id}>
              <EditCard edit={edit} />
            </li>
          ))}
        </ul>
      )}
    </StudioFrame>
  )
}

function EditCard({ edit }: { edit: Edit }) {
  const missing = emptySlots(edit)
  const to = pathTo('studio-edit', { editId: edit.id }) ?? '/'
  const bars = edit.wave.filter((_, i) => i % 2 === 0)
  return (
    <Link to={to} className={styles.card}>
      <span className={styles.cardFrame}>
        <Frame ratio="16 / 9" radius="var(--r-lg)">
          <Picture picture={edit.picture} alt="" />
          <span aria-hidden="true" className={styles.cardShade} />
          <span aria-hidden="true" className={styles.cardWave}>
            {bars.map((level, i) => (
              <span key={i} style={{ height: `${Math.round(level * 100)}%` }} />
            ))}
          </span>
          <span className={styles.cardPills} aria-hidden="true">
            {missing === 0 ? <Pill tone="bone">Ready</Pill> : <Pill>{count(missing, 'play', 'plays')} short</Pill>}
          </span>
        </Frame>
      </span>
      <span className={styles.cardText}>
        <span className={styles.cardTitleRow}>
          <span className={styles.cardTitle}>
            {edit.name}
            <span className="visually-hidden">, {missing === 0 ? 'ready' : `${count(missing, 'play', 'plays')} short`}</span>
          </span>
          <span className="muted">{duration(edit.lengthSec)}</span>
        </span>
        <Facts facts={[edit.genre, count(edit.slots.length, 'play')]} layout="ends" className={styles.cardFacts} />
      </span>
    </Link>
  )
}

const RESULTS: Readonly<Record<Outcome, string>> = { win: 'Won', loss: 'Lost', draw: 'Draw' }
const result = (match: Match) => RESULTS[outcomeOf(match.score)]

function MatchCards({ library, picked }: { library: Library; picked: Readonly<Record<string, { killIds: readonly string[] }>> }) {
  const [shown, setShown] = useState(MATCHES_SHOWN)
  const matches = library.matches
  if (matches.length === 0) return <p className="soft">Your matches show up here once a demo is in</p>
  return (
    <div className={styles.list}>
      <ul className={styles.grid + ' ' + styles.grid4} aria-label="Matches">
        {matches.slice(0, shown).map((match) => {
          const best = match.playIds.map((id) => library.plays[id]).find((play) => play?.best) ?? library.plays[match.playIds[0] ?? '']
          const kills = picked[match.id]?.killIds.length ?? 0
          return (
            <li key={match.id}>
              <Link to={pathTo('studio-match', { matchId: match.id }) ?? '/'} className={styles.card}>
                <span className={styles.cardFrame}>
                  <Frame ratio="16 / 9" radius="var(--r-lg)">
                    <Picture picture={best?.picture ?? match.picture} alt="" />
                    <span className={styles.cardPills} aria-hidden="true">
                      <Pill>{result(match)}</Pill>
                      {kills > 0 && <Pill tone="bone">{kills} picked</Pill>}
                    </span>
                  </Frame>
                </span>
                <span className={styles.cardText}>
                  <span className={styles.cardTitle}>
                    {matchTitle(match)}
                    <span className="visually-hidden">
                      , {result(match).toLowerCase()}
                      {kills > 0 ? `, ${kills} picked` : ''}
                    </span>
                  </span>
                  <Facts facts={[whereAndWhen(match), count(match.stats.kills, 'kill')]} layout="ends" className={styles.cardFacts} />
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
      {shown < matches.length && (
        <Button variant="tonal" className={styles.more} onClick={() => setShown((n) => n + MATCHES_SHOWN)}>
          Show more
        </Button>
      )}
    </div>
  )
}
