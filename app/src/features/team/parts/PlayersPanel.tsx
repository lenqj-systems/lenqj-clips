import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { pathTo } from '../../../app/features'
import { useAdapter } from '../../../data/hooks'
import { amount, type Fact } from '../../../domain/format'
import { decimal, joinedNames, type Team, type TeamMember, type TeamSummary } from '../../../domain/team'
import { useFailed } from '../../../parts/useFailed'
import { AskFirst } from '../../../ui/AskFirst'
import { Button } from '../../../ui/Button'
import { CopyLinkButton } from '../../../ui/CopyLinkButton'
import { cx } from '../../../ui/cx'
import { Facts } from '../../../ui/Facts'
import { Icon } from '../../../ui/Icon'
import { useNotice } from '../../../ui/notice'
import { Avatar } from '../../../ui/Picture'
import { useKeepFocus } from '../../../ui/useKeepFocus'
import { YouTag } from '../../../ui/YouTag'
import { useCopiedLinks } from '../hooks'
import styles from './PlayersPanel.module.css'
import { InvitedTag } from './Tags'
import { TeamPanel } from './TeamPanel'

/** Who is in the team, and who was asked. Anyone can leave; whoever looks after the team takes the others out. */
export function PlayersPanel({ team, summary }: { team: Team; summary: TeamSummary }) {
  const { team: teamData } = useAdapter()
  const notice = useNotice()
  const failed = useFailed()
  const { markCopied, isCopied } = useCopiedLinks()
  const [panel, keepFocus] = useKeepFocus<HTMLElement>()
  const [editing, setEditing] = useState(false)
  const [asking, setAsking] = useState<TeamMember['id']>()
  const you = team.members.find((member) => member.you)

  const takeOut = (member: TeamMember) => {
    setAsking(undefined)
    const gone = member.you ? teamData.leaveTeam().then(() => notice(`You left ${team.name}`)) : teamData.removeMember(member.id)
    gone.catch(failed('That didn’t work. Try again.'))
  }

  /** What stands at the end of a player's row. */
  const endOf = (member: TeamMember): ReactNode => {
    if (editing) {
      return (
        <Button size="sm" aria-label={member.you ? `Leave ${team.name}` : `Remove ${member.name}`} onClick={() => setAsking(member.id)}>
          {member.you ? 'Leave' : 'Remove'}
        </Button>
      )
    }
    const code = member.inviteCode
    return (
      code && (
        <CopyLinkButton
          copied={isCopied(code)}
          url={pathTo('team-join', { code }) ?? '/'}
          onCopied={() => markCopied(code)}
          what={`${member.name}’s link`}
          className={styles.send}
        />
      )
    )
  }

  return (
    <TeamPanel
      title="Players"
      bare
      ref={panel}
      onPress={keepFocus}
      aside={
        team.lead ? (
          <Button
            variant="text"
            aria-label={editing ? undefined : 'Edit the players'}
            onClick={() => {
              setEditing(!editing)
              setAsking(undefined)
            }}
          >
            {editing ? 'Done' : 'Edit'}
          </Button>
        ) : (
          <Button variant="text" aria-label={`Leave ${team.name}`} onClick={() => setAsking(you?.id)}>
            Leave
          </Button>
        )
      }
    >
      <ul className={styles.members}>
        {team.members.map((member) => (
          <li key={member.id}>
            {asking === member.id ? (
              <AskFirst
                question={member.you ? `Leave ${team.name}?` : `Remove ${member.name}?`}
                detail={goesWith(member, team)}
                yes={member.you ? 'Leave' : 'Remove'}
                no={member.you ? 'Stay' : 'Keep'}
                onYes={() => takeOut(member)}
                onNo={() => setAsking(undefined)}
                className={styles.ask}
              />
            ) : (
              <Row member={member} facts={factsOf(member, summary)} end={endOf(member)} />
            )}
          </li>
        ))}
      </ul>
    </TeamPanel>
  )
}

/** What else is gone with a player. */
function goesWith(member: TeamMember, team: Team): string | undefined {
  if (member.status === 'invited') return member.inviteCode ? 'Their link stops working' : 'Their invite is taken back'
  if (member.you && joinedNames(team).length === 1) return 'You’re the only one in, so the team ends'
  if (!team.montages.some((montage) => montage.by === member.name)) return undefined
  return member.you ? 'The montages you made go with you' : 'The montages they made go with them'
}

function factsOf(member: TeamMember, summary: TeamSummary): Fact[] {
  const line = summary.players.find((player) => player.name === member.name)
  return line ? [[decimal(line.rating), 'rating'], amount(line.plays, 'play')] : ['No matches yet']
}

/** A player, who opens their page unless the row has a button of its own. */
function Row({ member, facts, end }: { member: TeamMember; facts: readonly Fact[]; end: ReactNode }) {
  const { handle } = member
  const body = (
    <>
      <Avatar name={member.name} picture={member.avatar} size={48} className={cx(member.you && styles.ring)} />
      <span className={styles.text}>
        <span className={styles.name}>
          <span className={styles.nameText}>{member.name}</span>
          {member.you && <YouTag />}
          {member.status === 'invited' && <InvitedTag />}
        </span>
        <Facts facts={facts} className={styles.facts} />
      </span>
    </>
  )
  if (end || !handle) {
    return (
      <div className={styles.member}>
        {body}
        {end}
      </div>
    )
  }
  return (
    <Link to={pathTo('profile', { handle }) ?? '/'} className={cx(styles.member, styles.link)}>
      {body}
      <Icon name="next" size="sm" className={styles.chevron} />
    </Link>
  )
}
