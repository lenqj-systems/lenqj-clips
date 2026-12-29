import { useId, useState, type FormEvent } from 'react'
import { pathTo } from '../../app/features'
import { useAdapter } from '../../data/hooks'
import { count, known } from '../../domain/format'
import {
  autoTag,
  cleanTag,
  draftRecord,
  likelyPlayers,
  TAG_MAX,
  TEAM_MAX,
  TEAM_MIN_OTHERS,
  TEAM_NAME_MAX,
  type MadeTeam,
  type TeamCandidates,
} from '../../domain/team'
import type { Picture } from '../../domain/types'
import { FirstDemo } from '../../parts/FirstDemo'
import { Missing } from '../../parts/Missing'
import { PageMessage } from '../../parts/PageMessage'
import { useFailed } from '../../parts/useFailed'
import { Button, ButtonLink } from '../../ui/Button'
import { CopyLinkButton } from '../../ui/CopyLinkButton'
import { cx } from '../../ui/cx'
import { Dock } from '../../ui/Dock'
import { Facts } from '../../ui/Facts'
import { Icon } from '../../ui/Icon'
import { Avatar } from '../../ui/Picture'
import { TextField } from '../../ui/TextField'
import { useNarrow, usePhone } from '../../ui/useMediaQuery'
import { useCopiedLinks, useTeam, useTeamCandidates } from './hooks'
import { Crest } from './parts/Crest'
import { Faces } from './parts/Faces'
import styles from './TeamNewPage.module.css'

/** Make a team: a name, a tag and the players it is made of. Then the invites. */
export default function TeamNewPage() {
  const { data: candidates, loading, error, retry } = useTeamCandidates()
  const { data: team } = useTeam()
  const [made, setMade] = useState<MadeTeam | null>(null)

  if (made) return <Made made={made} />
  if (candidates === undefined) return <Missing waiting={loading} error={error} retry={retry} />
  if (team) {
    return (
      <PageMessage title={`You’re in ${team.name}`} line="Leave it first to make another team" next={{ to: pathTo('team'), label: 'Go to your team' }} />
    )
  }
  if (candidates.candidates.length < TEAM_MIN_OTHERS) return <NobodyYet />
  return <TeamForm candidates={candidates} onMade={setMade} />
}

/** A team is made of players the player was in a match with: the demos say who they are. */
function NobodyYet() {
  return (
    <div className={cx('page', styles.page, styles.nobody)}>
      <Intro line="You pick your teammates from the demos you upload" />
      <FirstDemo line="Your teammates show up here" />
    </div>
  )
}

function Intro({ line }: { line: string }) {
  return (
    <div className={styles.intro}>
      <h1 className={cx('t-display', styles.title)}>Make a team</h1>
      <p className={styles.lead}>{line}</p>
    </div>
  )
}

function TeamForm({ candidates, onMade }: { candidates: TeamCandidates; onMade: (made: MadeTeam) => void }) {
  const adapter = useAdapter()
  const failed = useFailed()
  const phone = usePhone()
  const narrow = useNarrow()
  const hintId = useId()

  const [name, setName] = useState('')
  // The tag follows the name until the player types one of their own.
  const [ownTag, setOwnTag] = useState<string | null>(null)
  const [picked, setPicked] = useState<ReadonlySet<string>>(() => new Set(likelyPlayers(candidates.candidates)))
  const [asking, setAsking] = useState(false)

  const trimmed = name.trim()
  const tag = ownTag ?? autoTag(trimmed)
  /** The one it is made with: a tag taken out again goes back to the name's own. */
  const lastTag = cleanTag(tag) || autoTag(trimmed)
  const players = candidates.candidates.filter((candidate) => picked.has(candidate.id))
  const people = [candidates.you, ...players]
  const hint = missing({ name: trimmed, tag: lastTag, others: players.length })
  const record = draftRecord(
    candidates.matches,
    people.map((person) => person.id),
  )

  const toggle = (id: string) =>
    setPicked((was) => {
      const next = new Set(was)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (hint || asking) return
    setAsking(true)
    adapter.team
      .makeTeam({ name: trimmed, tag: lastTag, players: players.map((player) => player.id) })
      .then(onMade, (error: unknown) => {
        setAsking(false)
        failed('The team wasn’t made. Try again.')(error)
      })
  }

  const button = (
    <Button type="submit" variant="next" block={phone} disabled={Boolean(hint) || asking} aria-describedby={hintId}>
      Make the team
    </Button>
  )
  const hintLine = (
    <p id={hintId} role="status" className={styles.hint}>
      {hint}
    </p>
  )

  return (
    <form className={cx('page', styles.page, styles.layout)} onSubmit={submit} noValidate>
      <div className={styles.form}>
        <Intro line="Montages and stats from the matches you play together" />

        {narrow && <Preview name={trimmed} tag={tag} people={people} you={candidates.you.name} record={record} compact />}

        <div className={styles.fields}>
          <TextField
            label="Name"
            value={name}
            maxLength={TEAM_NAME_MAX}
            autoComplete="off"
            spellCheck={false}
            onChange={(event) => setName(event.target.value)}
          />
          <TextField
            label="Tag"
            value={tag}
            maxLength={TAG_MAX}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            className={styles.tagInput}
            onChange={(event) => setOwnTag(cleanTag(event.target.value))}
          />
        </div>

        <fieldset className={styles.players}>
          <legend className={styles.label}>Players</legend>
          {candidates.candidates.map((candidate) => (
            <label key={candidate.id} className={styles.player}>
              <input
                type="checkbox"
                className={cx('visually-hidden', styles.box)}
                checked={picked.has(candidate.id)}
                onChange={() => toggle(candidate.id)}
              />
              <Avatar name={candidate.name} picture={candidate.avatar} size={44} />
              <span className={styles.who}>
                <span className={styles.playerName}>{candidate.name}</span>
                <span className={styles.sub}>{count(candidate.together, 'match', 'matches')} with you</span>
              </span>
              <span aria-hidden="true" className={styles.check}>
                <Icon name="check" size="sm" />
              </span>
            </label>
          ))}
        </fieldset>

        {phone ? (
          <Dock label="Make the team">
            {hintLine}
            {button}
          </Dock>
        ) : (
          <div className={styles.actions}>
            {button}
            {hintLine}
          </div>
        )}
      </div>

      {!narrow && <Preview name={trimmed} tag={tag} people={people} you={candidates.you.name} record={record} />}
    </form>
  )
}

/** What still keeps the team from being made, or nothing. */
function missing({ name, tag, others }: { name: string; tag: string; others: number }): string {
  if (!name) return 'Add a name'
  if (!tag) return 'Add a tag'
  if (others < TEAM_MIN_OTHERS) return 'Pick at least two players'
  if (others > TEAM_MAX - 1) return `A team has up to ${TEAM_MAX} players, you included`
  return ''
}

interface PreviewProps {
  name: string
  tag: string
  people: readonly { name: string; avatar?: Picture | undefined }[]
  you: string
  record: { matches: number; won: number; plays: number }
  /** One line under the heading, where there is no room beside the form. */
  compact?: boolean
}

/** The team as it will look, filled in while the player types. */
function Preview({ name, tag, people, you, record, compact = false }: PreviewProps) {
  return (
    <aside className={cx(styles.preview, compact && styles.compact)} aria-label="Preview">
      <div className={styles.previewTop}>
        {name && tag ? <Crest tag={tag} size={compact ? 60 : 88} /> : <span aria-hidden="true" className={styles.crestEmpty} />}
        <div className={styles.previewName}>
          <p className={cx(styles.teamName, !name && styles.unnamed)}>{name || 'Team name'}</p>
          <Facts facts={known(count(people.length, 'player'), compact && `${count(record.plays, 'play')} in 30 days`)} className={styles.previewSub} />
        </div>
      </div>
      {!compact && (
        <>
          <Faces people={people} size={40} you={you} />
          <div className={styles.window}>
            <h2 className={styles.windowTitle}>Last 30 days</h2>
            <dl className={styles.windowStats}>
              <div className={styles.stat}>
                <dt>Matches</dt>
                <dd>{record.matches}</dd>
              </div>
              <div className={styles.stat}>
                <dt>Won</dt>
                <dd>{record.won}</dd>
              </div>
              <div className={styles.stat}>
                <dt>Plays</dt>
                <dd>{record.plays}</dd>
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
      ? 'Your invites are sent'
      : links.length === 1
        ? `Send the link to ${first.name}`
        : sent.length > 0
          ? 'Send the link to the others'
          : 'Send each one their link'

  return (
    <div className={cx('page', styles.page)}>
      <div className={styles.made}>
        <div className={styles.madeHead}>
          <Crest tag={made.team.tag} size={phone ? 60 : 72} />
          <div>
            <h1 className={cx('t-headline', styles.madeTitle)}>{made.team.name} is ready</h1>
            <p className={styles.lead}>{line}</p>
          </div>
        </div>

        <ul className={styles.invites}>
          {made.invites.map((invite) => {
            const path = invite.code ? (pathTo('team-join', { code: invite.code }) ?? '/') : undefined
            return (
              <li key={invite.name} className={styles.invite}>
                <Avatar name={invite.name} picture={invite.avatar} size={44} />
                <span className={styles.playerName}>{invite.name}</span>
                {invite.sent || !path ? (
                  <span className={styles.sent}>
                    <Icon name="check" size="sm" />
                    Invite sent
                  </span>
                ) : (
                  <CopyLinkButton copied={isCopied(invite.name)} url={path} onCopied={() => markCopied(invite.name)} what={`${invite.name}’s link`} />
                )}
              </li>
            )
          })}
        </ul>

        <ButtonLink to={pathTo('team') ?? '/'} variant="next" block={phone} className={styles.open}>
          Open the team page
        </ButtonLink>
      </div>
    </div>
  )
}
