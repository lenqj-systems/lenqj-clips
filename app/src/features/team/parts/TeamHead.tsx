import { pathTo } from '../../../app/features'
import { count } from '../../../domain/format'
import { recordText } from '../../../domain/outcome'
import { TEAM_MAX, type Team, type TeamSummary } from '../../../domain/team'
import { Facts } from '../../../ui/Facts'
import { PageHead } from '../../../ui/PageHead'
import { PageTabs } from '../../../ui/PageTabs'
import { usePhone } from '../../../ui/useMediaQuery'
import { Crest } from './Crest'
import { InviteButton } from './InviteButton'

interface TeamHeadProps {
  team: Pick<Team, 'name' | 'tag' | 'inviteCode' | 'members'>
  /** What all of its matches add up to. */
  summary: Pick<TeamSummary, 'matches' | 'record'>
}

/** The team's mark, name and record, the invite while there is room, and its pages as tabs. */
export function TeamHead({ team, summary }: TeamHeadProps) {
  const phone = usePhone()
  const size = team.members.length
  return (
    <>
      <PageHead
        title={team.name}
        mark={<Crest tag={team.tag} size={phone ? 56 : 72} />}
        aside={size < TEAM_MAX && <InviteButton code={team.inviteCode} />}
      >
        <Facts facts={[summary.matches > 0 ? [recordText(summary.record), 'in the last 30 days'] : count(size, 'player')]} />
      </PageHead>
      <PageTabs
        label="Team"
        pages={[
          { to: pathTo('team'), label: 'Overview' },
          { to: pathTo('team-stats'), label: 'Stats' },
        ]}
      />
    </>
  )
}
