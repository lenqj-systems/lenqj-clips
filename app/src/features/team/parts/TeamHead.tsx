import { score } from '../../../domain/format'
import type { Team } from '../../../domain/team'
import { Facts } from '../../../ui/Facts'
import { Crest } from './Crest'
import { InviteButton } from './InviteButton'
import { TeamNav, type TeamView } from './TeamNav'
import styles from './head.module.css'

interface TeamHeadProps {
  team: Pick<Team, 'name' | 'tag' | 'members' | 'inviteCode'>
  record: { won: number; lost: number }
  view: TeamView
}

/** The team's mark, name and record, the invite, and the Overview and Stats tabs. */
export function TeamHead({ team, record, view }: TeamHeadProps) {
  return (
    <header className={styles.head}>
      <div className={styles.top}>
        <Crest tag={team.tag} className={styles.crest} />
        <div className={styles.title}>
          <h1 className="t-headline">{team.name}</h1>
          <Facts facts={[[score(record.won, record.lost), 'in the last 30 days']]} className={styles.record} />
        </div>
        <InviteButton code={team.inviteCode} />
      </div>
      <TeamNav current={view} />
    </header>
  )
}
