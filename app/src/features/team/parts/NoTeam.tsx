import { pathTo } from '../../../app/features'
import { ButtonLink } from '../../../ui/Button'
import styles from './head.module.css'

/** Before the player has a team: what a team is, and the one step to make one. */
export function NoTeam() {
  return (
    <div className={`page ${styles.none}`}>
      <h1 className="t-headline">No team yet.</h1>
      <p className="soft">Montages and stats from the matches you play together.</p>
      <ButtonLink to={pathTo('team-new') ?? '/'} variant="next" size="lg" icon="plus">
        Make a team
      </ButtonLink>
    </div>
  )
}
