import type { ReactNode } from 'react'
import { pathTo } from '../../../app/features'
import { destinations } from '../../../config/destinations'
import { useAdapter } from '../../../data/hooks'
import type { Team, TeamMontage } from '../../../domain/team'
import { DownloadButton } from '../../../parts/DownloadButton'
import { PostButton } from '../../../parts/PostButton'
import { WorkButtons } from '../../../parts/WorkButtons'
import { montageWork, type Underway } from '../../../parts/workStage'
import { Button } from '../../../ui/Button'
import { CopyLinkButton } from '../../../ui/CopyLinkButton'
import { WorkLine } from '../../../ui/WorkRows'
import { useCopiedLinks, useTeamPosted } from '../hooks'
import { isYours, postingLine } from '../montage'
import styles from './TeamMontageActions.module.css'

interface TeamMontageActionsProps {
  team: Team
  montage: TeamMontage
  /** At the far end of the buttons, where there is room. */
  aside?: ReactNode
}

/** Under a team montage: how far it is, then what can be done with it. Everyone in the team downloads it; its maker posts it. */
export function TeamMontageActions({ team, montage, aside }: TeamMontageActionsProps) {
  const { status } = montage
  if (status.kind !== 'ready') return <OnItsWay montage={montage} status={status} />
  return <Ready team={team} montage={montage} status={status} aside={aside} />
}

function OnItsWay({ montage, status }: { montage: TeamMontage; status: Underway }) {
  const adapter = useAdapter()
  return (
    <div className={styles.underway}>
      <WorkLine state={montageWork(status, 'team')} />
      {status.kind === 'failed' && (
        <WorkButtons name={montage.title} actions={['retry']} act={{ retry: () => adapter.team.retryTeamMontage(montage.id) }} />
      )}
    </div>
  )
}

type Out = Extract<TeamMontage['status'], { kind: 'ready' }>

function Ready({ team, montage, status, aside }: TeamMontageActionsProps & { status: Out }) {
  const adapter = useAdapter()
  const { markCopied, isCopied } = useCopiedLinks()
  const [posted, toggle] = useTeamPosted(montage.id, status.posted, (id, next) => adapter.team.setTeamMontagePosted(id, next))
  const yours = isYours(team, montage)
  // Waiting for one player only, their link is the next thing to send.
  const [only, another] = montage.waitsFor
  const code = another === undefined ? team.members.find((member) => member.name === only)?.inviteCode : undefined

  return (
    <div className={styles.actions}>
      <div className={styles.buttons}>
        <DownloadButton target={{ kind: 'montage', id: montage.id }} video={status.video} />
        {yours && montage.waitsFor.length > 0 && <Button disabled>{destinations.get('community').post}</Button>}
        {yours && montage.waitsFor.length === 0 && <PostButton posted={posted} onToggle={toggle} />}
        {aside}
      </div>
      <div className={styles.standing}>
        <p className={styles.note}>{postingLine(montage, { yours, posted })}</p>
        {code && (
          <CopyLinkButton
            copied={isCopied(code)}
            url={pathTo('team-join', { code }) ?? '/'}
            onCopied={() => markCopied(code)}
            what={`${only}’s link`}
            size="md"
          />
        )}
      </div>
    </div>
  )
}
