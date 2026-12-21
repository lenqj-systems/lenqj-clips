import { useId, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { pathTo } from '../../app/features'
import { useSessionState } from '../../app/session'
import { useAdapter } from '../../data/hooks'
import { compact, count } from '../../domain/format'
import { mapName } from '../../domain/library'
import type { Challenge } from '../../domain/social'
import type { Play } from '../../domain/types'
import { Button } from '../../ui/Button'
import { ClipCard } from '../../ui/ClipCard'
import { cx } from '../../ui/cx'
import { Icon } from '../../ui/Icon'
import { useNotice } from '../../ui/notice'
import { Frame, Picture } from '../../ui/Picture'
import { Section } from '../../ui/Section'
import { Sheet } from '../../ui/Sheet'
import { usePhone } from '../../ui/useMediaQuery'
import { useNow } from '../../ui/useNow'
import { CommunityFrame } from './parts/CommunityFrame'
import { FeatureCard } from './parts/FeatureCard'
import { PickCard } from './parts/PickCard'
import { useOpenClips } from './parts/useOpenClips'
import { useChallenge } from './useSocial'
import { kindLabel, repLine, timeLeft } from './words'
import styles from './CommunityChallengePage.module.css'

const POSTS = 'Entering posts it to the community.'

/** The week's challenge: what counts, entering one of your plays, the best entries so far, last week's winner. */
export default function CommunityChallengePage() {
  const { data } = useChallenge()
  return <CommunityFrame>{data && <ChallengeView challenge={data} />}</CommunityFrame>
}

function ChallengeView({ challenge }: { challenge: Challenge }) {
  const adapter = useAdapter()
  const { session } = useSessionState()
  const navigate = useNavigate()
  const location = useLocation()
  const notice = useNotice()
  const phone = usePhone()
  const now = useNow()
  const open = useOpenClips()
  const [picking, setPicking] = useState(false)
  const [choice, setChoice] = useState<string>()
  const [sending, setSending] = useState(false)

  const enteredId = challenge.entered?.playId
  const entry = enteredId ? challenge.top.find((clip) => clip.id === enteredId) : undefined
  const rivals = challenge.top.filter((clip) => clip.id !== enteredId)
  const lead = rivals[0]
  const enteredPlay = challenge.fits.find((play) => play.id === enteredId)
  const chosen = choice ?? enteredId ?? challenge.fits[0]?.id
  const kind = kindLabel(challenge.gameId, challenge.playKind)
  const noFit = Boolean(session) && challenge.fits.length === 0
  const entries = enteredId && entry ? [entry, ...rivals] : rivals

  const start = () => {
    if (!session) {
      navigate(`${pathTo('sign-in') ?? '/'}?next=${encodeURIComponent(location.pathname)}`)
      return
    }
    setChoice(undefined)
    setPicking(true)
  }

  const stop = () => {
    setPicking(false)
    setChoice(undefined)
  }

  const enter = () => {
    if (!chosen || sending) return
    setSending(true)
    adapter.social
      .enterChallenge(challenge.id, chosen)
      .then(stop)
      .catch(() => notice('Couldn’t enter your play. Try again.'))
      .finally(() => setSending(false))
  }

  const enterLabel = enteredId ? 'Use this play' : 'Enter this play'
  const enterDisabled = sending || !chosen || chosen === enteredId
  const picks = (
    <Picks
      plays={challenge.fits}
      chosen={chosen}
      onChoose={setChoice}
      legend={`Your ${kind} plays`}
      legendHidden={phone}
    />
  )

  let action
  if (picking && !phone) {
    action = (
      <>
        <div className={styles.buttons}>
          <Button variant="next" disabled={enterDisabled} onClick={enter}>
            {enterLabel}
          </Button>
          <Button variant="text" onClick={stop}>
            Cancel
          </Button>
        </div>
        <p className={styles.small}>{POSTS}</p>
      </>
    )
  } else if (enteredPlay) {
    action = (
      <div className={styles.entered}>
        <p className={styles.status} role="status">
          <span className={styles.statusIcon} aria-hidden="true">
            <Icon name="check" size={14} />
          </span>
          <span>
            You’re in with <span className={styles.play}>{enteredPlay.title}</span>.
          </span>
        </p>
        <Button size="sm" onClick={start} aria-label={`Change the play you entered, ${enteredPlay.title}`}>
          Change
        </Button>
      </div>
    )
  } else {
    action = (
      <>
        <Button variant="next" icon="plus" block={phone} disabled={noFit} onClick={start}>
          Enter a play
        </Button>
        <p className={styles.small}>{noFit ? 'None of your plays fit this one yet.' : POSTS}</p>
      </>
    )
  }

  const showPicks = picking && !phone
  return (
    <div className={styles.page}>
      <div className={styles.head}>
      <div className={cx(styles.panel, showPicks && styles.panelPicking)}>
        <div className={styles.about}>
          <h2 className={cx(styles.title, 't-display')}>{challenge.title}</h2>
          <p className={styles.rule}>{challenge.rule}</p>
          <p className={cx(styles.small, 'num')}>
            {timeLeft(challenge.endsAt, now)} · {count(challenge.entries, 'entry', 'entries')}
          </p>
          <div className={styles.action}>{action}</div>
        </div>
        {showPicks ? (
          <div className={styles.side}>{picks}</div>
        ) : (
          lead &&
          !phone && (
            <FeatureCard
              clip={lead}
              meta={repLine(lead)}
              badge="No. 1 so far"
              ratio="16 / 10"
              band="md"
              className={styles.side}
              onOpen={() => open(entries, entries.indexOf(lead))}
            />
          )
        )}
      </div>

      {phone && lead && (
        <FeatureCard clip={lead} meta={repLine(lead)} badge="No. 1 so far" onOpen={() => open(entries, entries.indexOf(lead))} />
      )}
      </div>

      {phone && (
        <Sheet open={picking} onClose={stop} title={`Your ${kind} plays`}>
          <div className={styles.sheet}>
            {picks}
            <Button variant="next" block disabled={enterDisabled} onClick={enter}>
              {enterLabel}
            </Button>
            <p className={styles.small}>{POSTS}</p>
            <Button block onClick={stop}>
              Cancel
            </Button>
          </div>
        </Sheet>
      )}

      {entries.length > 0 && (
        <Section title="Top entries">
          <div className={styles.entries}>
            {entries.map((clip, index) => {
              const yours = clip.id === enteredId
              const rank = rivals.indexOf(clip) + 1
              return (
                <ClipCard
                  key={clip.id}
                  clip={clip}
                  own={yours}
                  {...(yours ? { badge: 'You' } : { rank })}
                  line={repLine(clip)}
                  onOpen={() => open(entries, index)}
                />
              )
            })}
          </div>
        </Section>
      )}

      <Section title="Last week">
        <button
          type="button"
          className={styles.last}
          onClick={() => open([challenge.last.clip], 0)}
          aria-label={`Watch ${challenge.last.clip.title} by ${challenge.last.winner.name}, the winner of ${challenge.last.title}`}
        >
          <Frame ratio="16 / 9" radius="var(--r-md)">
            <Picture picture={challenge.last.clip.picture} alt="" />
          </Frame>
          <span className={styles.lastText}>
            <span className={styles.lastTitle}>{challenge.last.title}</span>
            <span className={styles.lastLine}>
              {challenge.last.winner.name} won with {challenge.last.clip.title}.
            </span>
            <span className={cx(styles.small, 'num')}>{compact(challenge.last.clip.rep)} +rep</span>
          </span>
        </button>
      </Section>
    </div>
  )
}

interface PicksProps {
  plays: readonly Play[]
  chosen: string | undefined
  onChoose: (playId: string) => void
  legend: string
  /** On a phone the sheet's title already says it. */
  legendHidden: boolean
}

/** The player's plays that fit, one to choose. */
function Picks({ plays, chosen, onChoose, legend, legendHidden }: PicksProps) {
  const name = useId()
  return (
    <fieldset className={styles.picks}>
      <legend className={legendHidden ? 'visually-hidden' : cx(styles.legend, 't-title-sm')}>{legend}</legend>
      <div className={styles.pickRow}>
        {plays.map((play) => (
          <PickCard
            key={play.id}
            play={play}
            name={name}
            meta={`${mapName(play.gameId, play.mapId)}, round ${play.round}`}
            checked={play.id === chosen}
            onChoose={() => onChoose(play.id)}
          />
        ))}
      </div>
    </fieldset>
  )
}
