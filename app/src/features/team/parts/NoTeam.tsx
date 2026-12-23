import { pathTo } from '../../../app/features'
import { PageMessage } from '../../../parts/PageMessage'
import { ButtonLink } from '../../../ui/Button'

/** Before the player has a team: what a team is, and the one step to make one. */
export function NoTeam() {
  return (
    <PageMessage title="No team yet." line="Montages and stats from the matches you play together.">
      <ButtonLink to={pathTo('team-new') ?? '/'} variant="next" icon="plus">
        Make a team
      </ButtonLink>
    </PageMessage>
  )
}
