import { useId, useState, type ReactNode } from 'react'
import { useAdapter } from '../../../data/hooks'
import { count, duration } from '../../../domain/format'
import { coverPlay, montagePlays, teamMontageLength, yourName, type Team, type TeamMatch, type TeamMontage } from '../../../domain/team'
import type { TeamPlay } from '../../../domain/teammates'
import { useFailed } from '../../../parts/useFailed'
import { Button } from '../../../ui/Button'
import { useViewer } from '../../../viewer/context'
import { montageCuts, montagePeople, teamMontageItem } from '../montage'
import styles from './MontagePanel.module.css'
import { TeamMontageActions } from './TeamMontageActions'
import { TeamMontageCard } from './TeamMontageCard'

/** The match's montage, or the way to make one: once its plays are in, and more than one of the team has some. */
export function MatchMontage({ team, match }: { team: Team; match: TeamMatch }) {
  const made = team.montages.find((montage) => montage.matchIds.length === 1 && montage.matchIds[0] === match.matchId)
  if (made) return <MadeMontage team={team} montage={made} />
  const plays = montagePlays(team, match)
  return plays.length > 0 ? <NewMontage team={team} match={match} plays={plays} title="Montage" /> : null
}

interface PanelProps {
  title: string
  /** Where the panel is under a heading of its own: "Montages" on the team page. */
  sub?: boolean
  plays: number
  players: number
  card: ReactNode
  /** What can be done about it. */
  children: ReactNode
}

/** The picture beside the words: "9 plays from 2 players", then what can be done. */
function Panel({ title, sub = false, plays, players, card, children }: PanelProps) {
  const titleId = useId()
  const Title = sub ? 'h3' : 'h2'
  return (
    <section aria-labelledby={titleId} className={styles.panel}>
      {card}
      <div className={styles.text}>
        <Title id={titleId} className="t-title-sm">
          {title}
        </Title>
        <p className="soft">
          {count(plays, 'play')} from {count(players, 'player')}
        </p>
        {children}
      </div>
    </section>
  )
}

interface NewMontageProps {
  team: Team
  match: TeamMatch
  /** What goes in it. */
  plays: readonly TeamPlay[]
  title: string
  sub?: boolean
}

/** A montage that can be made now, as it would come out, and the button that makes it. */
export function NewMontage({ team, match, plays, title, sub }: NewMontageProps) {
  const adapter = useAdapter()
  const failed = useFailed()
  const [asking, setAsking] = useState(false)
  const you = yourName(team)
  const players = [...new Set(plays.map((play) => play.by))]
  const length = teamMontageLength(plays)

  const make = () => {
    setAsking(true)
    adapter.team
      .makeMatchMontage(match.matchId)
      .catch(failed('The montage didn’t start. Try again.'))
      .finally(() => setAsking(false))
  }

  return (
    <Panel
      title={title}
      sub={sub}
      plays={plays.length}
      players={players.length}
      card={
        <TeamMontageCard
          picture={coverPlay(plays, you)?.picture ?? match.picture}
          durationSec={length}
          people={montagePeople(team, { players })}
          you={you}
          label={`The montage of this match: ${count(plays.length, 'play')}, about ${duration(length)}`}
          className={styles.card}
        />
      }
    >
      <Button variant="next" onClick={make} disabled={asking} className={styles.make}>
        Make the montage
      </Button>
    </Panel>
  )
}

function MadeMontage({ team, montage }: { team: Team; montage: TeamMontage }) {
  const viewer = useViewer()
  const underway = montage.status.kind !== 'ready'
  const said = [montage.title, count(montage.playIds.length, 'play'), duration(montage.durationSec)].join(', ')

  return (
    <Panel
      title={underway ? 'Montage' : montage.title}
      plays={montage.playIds.length}
      players={montage.players.length}
      card={
        <TeamMontageCard
          picture={montage.picture}
          durationSec={montage.durationSec}
          people={montagePeople(team, montage)}
          you={yourName(team)}
          ticks={montageCuts(team, montage)}
          label={underway ? `The montage of ${said}` : `Watch ${said}`}
          onOpen={() => viewer.open([teamMontageItem(team, montage)], 0)}
          underway={underway}
          className={styles.card}
        />
      }
    >
      <TeamMontageActions team={team} montage={montage} />
    </Panel>
  )
}
