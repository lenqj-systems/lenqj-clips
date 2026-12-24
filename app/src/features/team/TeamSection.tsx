import { pathTo } from '../../app/features'
import type { SlotProps } from '../../app/slots'
import { destinations } from '../../config/destinations'
import { useAdapter } from '../../data/hooks'
import { count, duration } from '../../domain/format'
import { cutPoints, matchFacts } from '../../domain/library'
import { names, playersWaiting, waitForPlays, type DemoTeamMontage, type MatchMate, type MatchTeam, type TeamStep } from '../../domain/teammates'
import type { Match, Player } from '../../domain/types'
import { DownloadButton } from '../../parts/DownloadButton'
import { PostButton } from '../../parts/PostButton'
import { postedLine } from '../../parts/usePosted'
import { workStage } from '../../parts/workStage'
import { Button } from '../../ui/Button'
import { CopyLinkButton } from '../../ui/CopyLinkButton'
import { Avatar, Frame, Picture } from '../../ui/Picture'
import { Progress } from '../../ui/Progress'
import { useViewer } from '../../viewer/context'
import { playItem } from '../../viewer/items'
import type { ViewerItem } from '../../viewer/types'
import { useCopiedLinks, useMatchTeam, useTeamPosted } from './hooks'
import { watchMontageItem, watchPlayItem } from './items'
import { Faces } from './parts/Faces'
import { HasThem } from './parts/Tags'
import { TeamMontageCard } from './parts/TeamMontageCard'
import styles from './TeamSection.module.css'

/** How many of a teammate's plays their row shows a picture of. */
const THUMBS = 3

/** "Your team" under a demo's plays in My plays: the others on the player's side, their plays and the team montage. */
export default function TeamSection({ match, player }: SlotProps['matchSection']) {
  const viewer = useViewer()
  const { data: team } = useMatchTeam(match.id)
  const { markCopied, isCopied } = useCopiedLinks()
  if (!team || team.mates.length === 0) return null

  const { step, montage } = team
  // Until the engine has looked for their plays there is nothing to say about anyone: who they are is enough.
  const looked = team.mates.some((mate) => mate.found !== undefined)
  // Then whoever has plays comes first.
  const mates = [...team.mates].sort((a, b) => Number(!a.found) - Number(!b.found))
  const facts = matchFacts(match)
  const watch = (mate: MatchMate) =>
    viewer.open(
      mate.plays.map((play) => watchPlayItem(play, facts, { kind: 'demo', matchId: match.id }, mate.avatar)),
      0,
    )

  return (
    <section aria-labelledby={`team-${match.id}`} className={styles.section}>
      <div className={styles.people}>
        <div className={styles.intro}>
          <h3 id={`team-${match.id}`} className="t-title">
            Your team
          </h3>
          <p className="soft">{step?.kind === 'waiting' ? 'Their plays come next' : 'Their plays stay private until they post them'}</p>
        </div>
        {looked ? (
          <ul className={styles.rows}>
            {mates.map((mate) => (
              <MateRow key={mate.name} mate={mate} onWatch={() => watch(mate)} copied={isCopied(mate.claimCode ?? '')} onCopied={markCopied} />
            ))}
          </ul>
        ) : (
          <div className={styles.who}>
            <Faces people={mates} size={40} />
            <span className={styles.names}>{names(mates.map((mate) => mate.name))}</span>
          </div>
        )}
      </div>
      {montage ? <DemoMontage match={match} team={team} montage={montage} player={player} facts={facts} /> : <Working step={step} />}
    </section>
  )
}

interface MateRowProps {
  mate: MatchMate
  onWatch: () => void
  copied: boolean
  onCopied: (code: string) => void
}

/** A teammate: their plays, to watch, and at the end that they have them or the link that gives them. */
function MateRow({ mate, onWatch, copied, onCopied }: MateRowProps) {
  const { name, avatar, plays, found, claimCode } = mate
  const ready = plays.length
  const who = (
    <>
      <Avatar name={name} picture={avatar} size={44} />
      <span className={styles.text}>
        <span className={styles.name}>{name}</span>
        {found !== undefined && <span className={styles.sub}>{found > 0 ? count(found, 'play') : 'No plays'}</span>}
      </span>
      {ready > 0 && (
        <span aria-hidden="true" className={styles.thumbs}>
          {plays.slice(0, THUMBS).map((play) => (
            <Frame key={play.id} ratio="9 / 16" radius={6} className={styles.thumb}>
              <Picture picture={play.picture} alt="" />
            </Frame>
          ))}
        </span>
      )}
    </>
  )

  return (
    <li className={styles.row}>
      {ready > 0 ? (
        <button type="button" className={styles.who} onClick={onWatch} aria-label={`Watch ${name}’s ${count(ready, 'play')}`}>
          {who}
        </button>
      ) : (
        <span className={styles.who}>{who}</span>
      )}
      <span className={styles.action}>
        {mate.onPlatform && ready > 0 ? (
          <HasThem plays={found ?? ready} />
        ) : claimCode ? (
          <CopyLinkButton
            copied={copied}
            url={pathTo('claim', { code: claimCode }) ?? '/'}
            onCopied={() => onCopied(claimCode)}
            what={`${name}’s link`}
          />
        ) : null}
      </span>
    </li>
  )
}

/** Where the montage will stand: how far the teammates' plays are. */
function Working({ step }: { step: TeamStep | undefined }) {
  if (!step || step.kind === 'waiting') return null
  const { line, figure, progress } = workStage(step, 'team')
  return (
    <div className={styles.working}>
      <Progress label={line} figure={figure} value={progress} />
    </div>
  )
}

interface DemoMontageProps {
  match: Match
  team: MatchTeam
  montage: DemoTeamMontage
  player: Player
  facts: readonly string[]
}

function DemoMontage({ match, team, montage, player, facts }: DemoMontageProps) {
  const adapter = useAdapter()
  const viewer = useViewer()
  const [posted, toggle] = useTeamPosted(montage.id, montage.posted, (id, next) => adapter.teammates.setMontagePosted(id, next))

  const waiting = playersWaiting(team.mates)
  const avatars = new Map(team.mates.map((mate) => [mate.name, mate.avatar]))
  const people = montage.players.map((name) => ({ name, avatar: name === player.name ? player.avatar : avatars.get(name) }))
  const plays = montage.playIds.flatMap((id) => team.plays[id] ?? [])
  const howMany = count(plays.length, 'play')

  const open = () => {
    const context = { kind: 'demo', matchId: match.id } as const
    const whole = watchMontageItem(
      { ...montage, title: 'Team montage', playCount: plays.length, name: player.name, avatar: player.avatar, players: people.length, facts },
      context,
    )
    const each = plays.map(
      (play): ViewerItem => (play.by === player.name ? playItem(play, match, player) : watchPlayItem(play, facts, context, avatars.get(play.by))),
    )
    viewer.open([whole, ...each], 0)
  }

  return (
    <div className={styles.montage}>
      <TeamMontageCard
        picture={montage.picture}
        durationSec={montage.durationSec}
        people={people}
        you={player.name}
        ticks={cutPoints(plays)}
        label={`Watch the team montage, ${howMany}, ${duration(montage.durationSec)}`}
        onOpen={open}
      />
      <div className={styles.montageText}>
        <h4 className="t-title-sm">Team montage</h4>
        <p className="soft">
          {howMany} from {count(people.length, 'player')}
        </p>
      </div>
      <div className={styles.buttons}>
        <DownloadButton target={{ kind: 'montage', id: montage.id }} video={montage.video} variant="tonal" />
        {waiting.length > 0 ? (
          <Button disabled>{destinations.get('community').post}</Button>
        ) : (
          <PostButton posted={posted} onToggle={toggle} />
        )}
      </div>
      <p className={styles.note}>{waiting.length > 0 ? waitForPlays(waiting) : postedLine(posted)}</p>
    </div>
  )
}
