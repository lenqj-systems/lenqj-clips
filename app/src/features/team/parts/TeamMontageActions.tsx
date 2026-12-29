import type { ReactNode } from 'react'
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
import { useCopiedLinks, useMakeMontage, useTeamPosted } from '../hooks'
import { isYours, linksToSend, matchWithoutThem, postingLine } from '../montage'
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
  const [posted, toggle] = useTeamPosted(montage.id, status.posted, (id, next) => adapter.team.setTeamMontagePosted(id, next))
  const yours = isYours(team, montage)
  const waits = yours && montage.waitsFor.length > 0

  return (
    <div className={styles.actions}>
      <div className={styles.buttons}>
        <DownloadButton target={{ kind: 'montage', id: montage.id }} video={status.video} />
        {waits && <Button disabled>{destinations.get('community').post}</Button>}
        {yours && !waits && <PostButton posted={posted} onToggle={toggle} />}
        {aside}
      </div>
      <div className={styles.standing}>
        <p className={styles.note}>{postingLine(montage, { yours, posted })}</p>
        {waits && (
          <>
            <SendLinks team={team} montage={montage} />
            <WithoutThem team={team} montage={montage} />
          </>
        )}
      </div>
    </div>
  )
}

interface WaitingProps {
  team: Team
  montage: TeamMontage
}

/** The link of each player it waits for: the next thing to send. */
function SendLinks({ team, montage }: WaitingProps) {
  const { markCopied, isCopied } = useCopiedLinks()
  const links = linksToSend(team, montage.waitsFor)
  return links.map(({ name, path }) => (
    <CopyLinkButton
      key={name}
      copied={isCopied(path)}
      url={path}
      onCopied={() => markCopied(path)}
      what={`${name}’s link`}
      label={montage.waitsFor.length > 1 ? `${name}’s link` : 'Copy link'}
      size="md"
    />
  ))
}

/** For when they never come: the same match's montage out of who is in the team. */
function WithoutThem({ team, montage }: WaitingProps) {
  const matchId = matchWithoutThem(team, montage)
  return matchId ? <MakeWithout matchId={matchId} montage={montage} /> : null
}

function MakeWithout({ matchId, montage }: Pick<WaitingProps, 'montage'> & { matchId: string }) {
  const { asking, make } = useMakeMontage(matchId)
  const [only, another] = montage.waitsFor
  return (
    <Button variant="text" onClick={make} disabled={asking} className={styles.without}>
      Make one without {another === undefined ? only?.name : 'them'}
    </Button>
  )
}
