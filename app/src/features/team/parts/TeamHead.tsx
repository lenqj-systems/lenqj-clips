import { pathTo } from '../../../app/features'
import { score } from '../../../domain/format'
import type { Team } from '../../../domain/team'
import { Facts } from '../../../ui/Facts'
import { PageHead } from '../../../ui/PageHead'
import { PageTabs } from '../../../ui/PageTabs'
import { usePhone } from '../../../ui/useMediaQuery'
import { Crest } from './Crest'
import { InviteButton } from './InviteButton'

interface TeamHeadProps {
  team: Pick<Team, 'name' | 'tag' | 'inviteCode'>
  record: { won: number; lost: number }
}

/** The team's mark, name and record, the invite, and its pages as tabs. */
export function TeamHead({ team, record }: TeamHeadProps) {
  const phone = usePhone()
  return (
    <>
      <PageHead title={team.name} mark={<Crest tag={team.tag} size={phone ? 56 : 72} />} aside={<InviteButton code={team.inviteCode} />}>
        <Facts facts={[[score(record.won, record.lost), 'in the last 30 days']]} />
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
