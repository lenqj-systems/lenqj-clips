import type { ReactNode } from 'react'
import { amount } from '../../../domain/format'
import type { Person } from '../../../domain/social'
import { FollowButton } from '../../../parts/FollowButton'
import { cx } from '../../../ui/cx'
import { Facts } from '../../../ui/Facts'
import { Icon } from '../../../ui/Icon'
import { Avatar } from '../../../ui/Picture'
import { usePhone } from '../../../ui/useMediaQuery'
import styles from './PersonHeader.module.css'

interface PersonHeaderProps {
  person: Person
  /** The weeks and challenges won, as chips with a tick. */
  wins?: readonly string[]
  /** The signed-in player's own page: no Follow. */
  self?: boolean
  /** What sits beside the name block: their best clip or play. */
  aside?: ReactNode
}

/** The top of a public page: the portrait, the name at size, how many follow, the wins and Follow. */
export function PersonHeader({ person, wins = [], self = false, aside }: PersonHeaderProps) {
  const phone = usePhone()
  return (
    <div className={cx(styles.top, aside !== undefined && styles.withAside)}>
      <div className={styles.person}>
        <Avatar name={person.name} picture={person.avatar} size={phone ? 92 : 152} radius={phone ? 20 : 30} className={styles.portrait} />
        <div className={styles.text}>
          <h1 className={styles.name}>{person.name}</h1>
          <Facts facts={[amount(person.followers, 'follower')]} className={styles.followers} />
        </div>
        {(wins.length > 0 || !self) && (
          <div className={styles.more}>
            {wins.length > 0 && (
              <ul className={styles.wins} aria-label="Won">
                {wins.map((win) => (
                  <li key={win} className={styles.win}>
                    <Icon name="check" size={14} stroke={2.2} />
                    {win}
                  </li>
                ))}
              </ul>
            )}
            {!self && (
              <div className={styles.follow}>
                <FollowButton creator={person} size="md" block={phone} />
              </div>
            )}
          </div>
        )}
      </div>
      {aside}
    </div>
  )
}
