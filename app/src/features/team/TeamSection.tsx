import { pathTo } from '../../app/features'
import type { SlotProps } from '../../app/slots'
import { destinations } from '../../config/destinations'
import { useAdapter } from '../../data/hooks'
import { count, duration } from '../../domain/format'
import { matchFacts } from '../../domain/library'
import { montageTicks, waitForPlays, type MatchMate, type MatchTeam } from '../../domain/team'
import type { Match, Player } from '../../domain/types'
import { DownloadButton } from '../../parts/DownloadButton'
import { PostButton } from '../../parts/PostButton'
import { postedLine } from '../../parts/usePosted'
import { Button } from '../../ui/Button'
import { Avatar, Frame, Picture } from '../../ui/Picture'
import { useViewer } from '../../viewer/context'
import { playItem } from '../../viewer/items'
import type { ViewerItem } from '../../viewer/types'
import { useCopiedLinks, useMatchTeam, useTeamPosted } from './hooks'
import { watchMontageItem, watchPlayItem } from './items'
import { CopyLinkButton } from '../../ui/CopyLinkButton'
import { HasThem } from './parts/Tags'
import { TeamMontageCard } from './parts/TeamMontageCard'
import styles from './TeamSection.module.css'

/** "Your team" under a demo's plays in My plays: the four others, their plays and the team montage. */
export default function TeamSection({ match, player }: SlotProps['matchSection']) {
  const { data: team } = useMatchTeam(match.id)
  if (!team || team.mates.length === 0) return null
  return <TeamBlock match={match} team={team} player={player} />
}

function TeamBlock({ match, team, player }: { match: Match; team: MatchTeam; player: Player }) {
  const viewer = useViewer()
  const { markCopied, isCopied } = useCopiedLinks()
  const facts = matchFacts(match)
  const context = { kind: 'demo', matchId: match.id } as const
  const matePlays = (mate: MatchMate) => mate.plays.map((play) => watchPlayItem(play, facts, context, mate.avatar))

  return (
    <section aria-labelledby={`team-${match.id}`} className={styles.section}>
      <div className={styles.people}>
        <div className={styles.intro}>
          <h3 id={`team-${match.id}`} className="t-title">
            Your team
          </h3>
          <p className="soft">Their plays stay private until they post them.</p>
        </div>
        <ul className={styles.rows}>
          {team.mates.map((mate) => {
            const plays = mate.plays.length
            const who = (
              <>
                <Avatar name={mate.name} picture={mate.avatar} size={44} />
                <span className={styles.text}>
                  <span className={styles.name}>{mate.name}</span>
                  <span className={styles.sub}>{plays ? count(plays, 'play') : 'No plays'}</span>
                </span>
                {plays > 0 && (
                  <span aria-hidden="true" className={styles.thumbs}>
                    {mate.plays.slice(0, 3).map((play) => (
                      <Frame key={play.id} ratio="9 / 16" radius={6} className={styles.thumb}>
                        <Picture picture={play.picture} alt="" />
                      </Frame>
                    ))}
                  </span>
                )}
              </>
            )
            const claim = mate.claimCode
            return (
              <li key={mate.name} className={styles.row}>
                {plays > 0 ? (
                  <button
                    type="button"
                    className={styles.who}
                    onClick={() => viewer.open(matePlays(mate), 0)}
                    aria-label={`Watch ${mate.name}’s ${count(plays, 'play')}`}
                  >
                    {who}
                  </button>
                ) : (
                  <span className={styles.who}>{who}</span>
                )}
                <span className={styles.action}>
                  {mate.onPlatform && plays > 0 ? (
                    <HasThem />
                  ) : claim ? (
                    <CopyLinkButton
                      copied={isCopied(claim)}
                      url={pathTo('claim', { code: claim }) ?? '/'} onCopied={() => markCopied(claim)}
                      what={`${mate.name}’s link`}
                    />
                  ) : null}
                </span>
              </li>
            )
          })}
        </ul>
      </div>
      {team.montage && <DemoMontage match={match} team={team} player={player} facts={facts} />}
    </section>
  )
}

function DemoMontage({ match, team, player, facts }: { match: Match; team: MatchTeam; player: Player; facts: readonly string[] }) {
  const adapter = useAdapter()
  const viewer = useViewer()
  const montage = team.montage
  const [posted, toggle] = useTeamPosted(montage?.id ?? '', montage?.posted ?? false, (id, next) =>
    adapter.team.setDemoMontagePosted(id, next),
  )
  if (!montage) return null

  const waiting = team.mates.filter((mate) => !mate.onPlatform && mate.plays.length > 0).map((mate) => mate.name)
  const avatars = new Map(team.mates.map((mate) => [mate.name, mate.avatar]))
  const people = montage.players.map((name) => ({ name, avatar: name === player.name ? player.avatar : avatars.get(name) }))
  const playCount = montage.playIds.length
  const context = { kind: 'demo', matchId: match.id } as const

  const open = () => {
    const video = watchMontageItem(
      {
        id: montage.id,
        title: 'Team montage',
        picture: montage.picture,
        durationSec: montage.durationSec,
        playCount,
        name: player.name,
        avatar: player.avatar,
        players: montage.players.length,
        facts,
      },
      context,
    )
    const plays = montage.playIds.flatMap((id): ViewerItem[] => {
      const play = team.plays[id]
      if (!play) return []
      if (play.by === player.name) return [playItem(play, match, player)]
      return [watchPlayItem(play, facts, context, avatars.get(play.by))]
    })
    viewer.open([video, ...plays], 0)
  }

  return (
    <div className={styles.montage}>
      <TeamMontageCard
        picture={montage.picture}
        durationSec={montage.durationSec}
        people={people}
        you={player.name}
        ticks={montageTicks(playCount)}
        label={`Watch the team montage, ${count(playCount, 'play')}, ${duration(montage.durationSec)}`}
        onOpen={open}
      />
      <div className={styles.montageText}>
        <h4 className="t-title-sm">Team montage</h4>
        <p className="soft num">
          {count(playCount, 'play')} from {count(montage.players.length, 'player')}
        </p>
      </div>
      <div className={styles.buttons}>
        <DownloadButton target={{ kind: 'montage', id: montage.id }} variant="tonal" />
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
