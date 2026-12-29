import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { pathTo } from '../../../app/features'
import { recordText } from '../../../domain/outcome'
import type { WaitingInvite } from '../../../domain/team'
import { names } from '../../../domain/teammates'
import { PageMessage } from '../../../parts/PageMessage'
import { ButtonLink } from '../../../ui/Button'
import { Icon } from '../../../ui/Icon'
import { useInvites } from '../hooks'
import { Crest } from './Crest'
import { InviteView } from './InviteView'
import styles from './NoTeam.module.css'

/** Before the player has a team: the invite that waits for them, or the one step to make a team. */
export function NoTeam() {
  const { data: invites = [], loading } = useInvites()
  const [first, another] = invites
  if (loading) return null
  if (!first) {
    return (
      <PageMessage title="No team yet" line="Montages and stats from the matches you play together">
        <MakeTeam next>Make a team</MakeTeam>
      </PageMessage>
    )
  }
  const other = <MakeTeam>Make your own team</MakeTeam>
  return another ? <Invites invites={invites}>{other}</Invites> : <InviteView code={first.code} other={other} />
}

function MakeTeam({ next = false, children }: { next?: boolean; children: string }) {
  return (
    <ButtonLink to={pathTo('team-new') ?? '/'} variant={next ? 'next' : 'text'} icon="plus" className={next ? undefined : styles.other}>
      {children}
    </ButtonLink>
  )
}

/** More than one team asks: each opens to what it is about. */
function Invites({ invites, children }: { invites: readonly WaitingInvite[]; children: ReactNode }) {
  return (
    <div className={`page ${styles.page}`}>
      <h1 className="t-headline">{invites.length} teams want you in</h1>
      <ul className={styles.invites}>
        {invites.map(({ code, team, members, record }) => (
          <li key={code}>
            <Link to={pathTo('team-join', { code }) ?? '/'} className={styles.invite}>
              <Crest tag={team.tag} size={56} />
              <span className={styles.text}>
                <span className={styles.name}>{team.name}</span>
                <span className={styles.facts}>
                  {names(members.map((member) => member.name))} {members.length === 1 ? 'is' : 'are'} in
                </span>
              </span>
              {record.won + record.lost + record.drawn > 0 && <span className={styles.record}>{recordText(record)}</span>}
              <Icon name="next" size="sm" className={styles.chevron} />
            </Link>
          </li>
        ))}
      </ul>
      {children}
    </div>
  )
}
