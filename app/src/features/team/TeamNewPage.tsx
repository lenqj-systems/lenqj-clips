import { useId, useState, type FormEvent } from 'react'
import { pathTo } from '../../app/features'
import { useSessionState } from '../../app/session'
import { useAdapter } from '../../data/hooks'
import { count } from '../../domain/format'
import {
  autoTag,
  cleanTag,
  draftRecord,
  TAG_MAX,
  TEAM_MIN_OTHERS,
  TEAM_NAME_MAX,
  type MadeTeam,
  type TeamCandidates,
} from '../../domain/team'
import type { Picture } from '../../domain/types'
import { Button, ButtonLink } from '../../ui/Button'
import { cx } from '../../ui/cx'
import { Icon } from '../../ui/Icon'
import { useNotice } from '../../ui/notice'
import { Avatar } from '../../ui/Picture'
import { usePhone } from '../../ui/useMediaQuery'
import { useCopiedLinks, useTeamCandidates } from './hooks'
import { CopyLinkButton } from '../../ui/CopyLinkButton'
import { Crest } from './parts/Crest'
import { Faces } from './parts/Faces'
import styles from './TeamNewPage.module.css'

const LEAD = 'Montages and stats from the matches you play together.'

/** Make a team: a name, a tag and the players it is made of. Then the invites. */
export default function TeamNewPage() {
  const { data, error } = useTeamCandidates()
  const [made, setMade] = useState<MadeTeam | null>(null)

  if (made) return <Made made={made} />
  if (data === undefined) {
    if (!error) return null
    return (
      <div className={cx('page', styles.page)}>
        <h1 className="t-display">Make a team</h1>
        <p className="soft">Your players didn’t load. Refresh the page to try again.</p>
      </div>
    )
  }
  return <TeamForm candidates={data} onMade={setMade} />
}

function TeamForm({ candidates, onMade }: { candidates: TeamCandidates; onMade: (made: MadeTeam) => void }) {
  const adapter = useAdapter()
  const notice = useNotice()
  const phone = usePhone()
  const { session } = useSessionState()
  const nameId = useId()
  const tagId = useId()
  const hintId = useId()

  const [name, setName] = useState('')
  // The tag follows the name until the player types one of their own.
  const [ownTag, setOwnTag] = useState<string | null>(null)
  const [picked, setPicked] = useState<ReadonlySet<string>>(() => new Set(candidates.candidates.map((c) => c.name)))
  const [asking, setAsking] = useState(false)

  const trimmed = name.trim()
  const tag = ownTag ?? autoTag(trimmed)
  const players = candidates.candidates.filter((candidate) => picked.has(candidate.name))
  const hint = !trimmed ? 'Add a name.' : players.length < TEAM_MIN_OTHERS ? 'Pick at least two players.' : ''

  const you = { name: candidates.you, avatar: session?.player.avatar }
  const people = [you, ...players]
  const record = draftRecord(
    candidates.matches,
    people.map((person) => person.name),
  )

  const toggle = (player: string) =>
    setPicked((was) => {
      const next = new Set(was)
      if (next.has(player)) next.delete(player)
      else next.add(player)
      return next
    })

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (hint || asking) return
    setAsking(true)
    adapter.team
      .makeTeam({
        name: trimmed,
        tag: cleanTag(tag) || autoTag(trimmed),
        players: players.map((player) => player.name),
      })
      .then(onMade, (error: unknown) => {
        setAsking(false)
        notice(error instanceof Error && error.message ? error.message : 'The team wasn’t made. Try again.')
      })
  }

  const button = (
    <Button type="submit" variant="next" size="lg" block={phone} disabled={Boolean(hint) || asking} aria-describedby={hintId}>
      Make the team
    </Button>
  )
  const hintLine = (
    <p id={hintId} className={styles.hint} aria-live="polite">
      {hint}
    </p>
  )

  return (
    <form className={cx('page', styles.page, styles.layout)} onSubmit={submit} noValidate>
      <div className={styles.form}>
        <div className={styles.intro}>
          <h1 className={cx('t-display', styles.title)}>Make a team</h1>
          <p className={styles.lead}>{LEAD}</p>
        </div>

        {phone && <Preview name={trimmed} tag={tag} people={people} you={candidates.you} record={record} phone />}

        <div className={styles.fields}>
          <div className={styles.field}>
            <label htmlFor={nameId} className={styles.label}>
              Name
            </label>
            <input
              id={nameId}
              type="text"
              value={name}
              maxLength={TEAM_NAME_MAX}
              autoComplete="off"
              spellCheck={false}
              className={styles.input}
              onChange={(event) => setName(event.target.value)}
            />
          </div>
          <div className={styles.field}>
            <label htmlFor={tagId} className={styles.label}>
              Tag
            </label>
            <input
              id={tagId}
              type="text"
              value={tag}
              maxLength={TAG_MAX}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              className={cx(styles.input, styles.tagInput)}
              onChange={(event) => setOwnTag(cleanTag(event.target.value))}
            />
          </div>
        </div>

        <fieldset className={styles.players}>
          <legend className={styles.label}>Players</legend>
          {candidates.candidates.map((candidate) => (
            <label key={candidate.name} className={styles.player}>
              <input
                type="checkbox"
                className={cx('visually-hidden', styles.box)}
                checked={picked.has(candidate.name)}
                onChange={() => toggle(candidate.name)}
              />
              <Avatar name={candidate.name} picture={candidate.avatar} size={44} />
              <span className={styles.who}>
                <span className={styles.playerName}>{candidate.name}</span>
                <span className={cx(styles.sub, 'num')}>{count(candidate.together, 'match', 'matches')} with you</span>
              </span>
              <span aria-hidden="true" className={styles.check}>
                <Icon name="check" size={15} stroke={2.4} />
              </span>
            </label>
          ))}
        </fieldset>

        {phone ? (
          <>
            <div className={styles.dock}>
              {hintLine}
              {button}
            </div>
            <div className={styles.dockSpace} />
          </>
        ) : (
          <div className={styles.actions}>
            {button}
            {hintLine}
          </div>
        )}
      </div>

      {!phone && <Preview name={trimmed} tag={tag} people={people} you={candidates.you} record={record} />}
    </form>
  )
}

interface PreviewProps {
  name: string
  tag: string
  people: readonly { name: string; avatar?: Picture | undefined }[]
  you: string
  record: { matches: number; won: number; plays: number }
  phone?: boolean
}

/** The team as it will look, filled in while the player types. */
function Preview({ name, tag, people, you, record, phone = false }: PreviewProps) {
  return (
    <aside className={styles.preview} aria-label="Preview">
      <div className={styles.previewTop}>
        {name ? <Crest tag={tag} size={phone ? 60 : 88} /> : <span aria-hidden="true" className={styles.crestEmpty} />}
        <div className={styles.previewName}>
          <p className={cx(styles.teamName, !name && styles.unnamed)}>{name || 'Team name'}</p>
          <p className={cx(styles.previewSub, 'num')}>
            {phone ? `${count(people.length, 'player')} · ${count(record.plays, 'play')} in 30 days` : count(people.length, 'player')}
          </p>
        </div>
      </div>
      {!phone && (
        <>
          <Faces people={people} size={40} you={you} className={styles.previewFaces} />
          <div className={styles.window}>
            <h2 className={styles.windowTitle}>Last 30 days</h2>
            <dl className={styles.windowStats}>
              <div className={styles.stat}>
                <dt>Matches</dt>
                <dd className="num">{record.matches}</dd>
              </div>
              <div className={styles.stat}>
                <dt>Won</dt>
                <dd className="num">{record.won}</dd>
              </div>
              <div className={styles.stat}>
                <dt>Plays</dt>
                <dd className="num">{record.plays}</dd>
              </div>
            </dl>
          </div>
        </>
      )}
    </aside>
  )
}

/** The team is made: who got an invite, and the links still to send. */
function Made({ made }: { made: MadeTeam }) {
  const phone = usePhone()
  const { markCopied, isCopied } = useCopiedLinks()
  const links = made.invites.filter((invite) => !invite.sent)
  const sent = made.invites.filter((invite) => invite.sent)
  const first = links[0]

  const line =
    links.length === 0 || !first
      ? 'Your invites are sent.'
      : links.length === 1
        ? `Send the link to ${first.name}.`
        : sent.length > 0
          ? 'Send the link to the others.'
          : 'Send each one their link.'

  return (
    <div className={cx('page', styles.page)}>
      <div className={styles.made}>
        <div className={styles.madeHead}>
          <Crest tag={made.team.tag} size={phone ? 60 : 72} />
          <div>
            <h1 className={cx('t-headline', styles.madeTitle)}>{made.team.name} is ready.</h1>
            <p className={styles.lead}>{line}</p>
          </div>
        </div>

        <ul className={styles.invites}>
          {made.invites.map((invite) => {
            const member = made.team.members.find((m) => m.name === invite.name)
            const path = invite.code ? (pathTo('team-join', { code: invite.code }) ?? '/') : undefined
            return (
              <li key={invite.name} className={styles.invite}>
                <Avatar name={invite.name} picture={member?.avatar} size={44} />
                <span className={styles.playerName}>{invite.name}</span>
                {invite.sent || !path ? (
                  <span className={styles.sent}>
                    <Icon name="check" size={16} stroke={2.2} />
                    Invite sent
                  </span>
                ) : (
                  <CopyLinkButton copied={isCopied(invite.name)} url={path} onCopied={() => markCopied(invite.name)} what={`${invite.name}’s link`} />
                )}
              </li>
            )
          })}
        </ul>

        <ButtonLink to={pathTo('team') ?? '/'} variant="next" size="lg" block={phone} className={styles.open}>
          Open the team page
        </ButtonLink>
      </div>
    </div>
  )
}
