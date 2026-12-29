import { pathTo } from '../../app/features'
import { useSessionState } from '../../app/session'
import type { SlotProps } from '../../app/slots'
import { useAdapter } from '../../data/hooks'
import type { Team, TeamMontage } from '../../domain/team'
import { waitForPlays } from '../../domain/teammates'
import { DownloadButton } from '../../parts/DownloadButton'
import { PostButton } from '../../parts/PostButton'
import { CopyLinkButton } from '../../ui/CopyLinkButton'
import { useCopiedLinks, useInvite, useLinkSignIn, useTeam, useTeamPosted } from './hooks'
import { readWatchKey } from './items'
import { isYours } from './montage'
import { SignInToKeep, WatchRow } from './parts/WatchParts'

/**
 * Under a video on the team's pages. A teammate's play: send them their invite. A team montage: download it, and
 * whoever made it posts it. A play on an invite: sign in to keep it.
 */
export default function TeamWatchActions({ item }: SlotProps['watchActions']) {
  const ref = readWatchKey(item.key)
  if (ref?.context.kind === 'team') return ref.what === 'montage' ? <MontageActions id={ref.montageId} /> : <PlayActions id={ref.playId} />
  if (ref?.context.kind === 'join' && ref.what === 'play') return <JoinActions code={ref.context.code} id={ref.playId} />
  return null
}

type Out = Extract<TeamMontage['status'], { kind: 'ready' }>

function MontageActions({ id }: { id: string }) {
  const { data: team } = useTeam()
  const montage = team?.montages.find((one) => one.id === id)
  if (!team || montage?.status.kind !== 'ready') return null
  return <OutActions team={team} montage={montage} status={montage.status} />
}

function OutActions({ team, montage, status }: { team: Team; montage: TeamMontage; status: Out }) {
  const adapter = useAdapter()
  const [posted, toggle] = useTeamPosted(montage.id, status.posted, (id, next) => adapter.team.setTeamMontagePosted(id, next))
  const yours = isYours(team, montage)
  const waits = yours && montage.waitsFor.length > 0
  return (
    <WatchRow note={waits ? waitForPlays(montage.waitsFor) : undefined}>
      <DownloadButton target={{ kind: 'montage', id: montage.id }} video={status.video} align="end" />
      {yours && !waits && <PostButton posted={posted} onToggle={toggle} />}
    </WatchRow>
  )
}

function PlayActions({ id }: { id: string }) {
  const { data: team } = useTeam()
  const { markCopied, isCopied } = useCopiedLinks()
  const by = team?.plays[id]?.by
  const member = team?.members.find((one) => one.name === by)
  if (!member || member.you) return null
  const code = member.inviteCode
  if (member.status === 'joined' || !code) return <WatchRow note={`${member.name} has it`} />
  return (
    <WatchRow note={`Private until ${member.name} joins`}>
      <CopyLinkButton
        copied={isCopied(code)}
        url={pathTo('team-join', { code }) ?? '/'}
        onCopied={() => markCopied(code)}
        what={`${member.name}’s link`}
        label={`Copy ${member.name}’s link`}
        size="md"
      />
    </WatchRow>
  )
}

function JoinActions({ code, id }: { code: string; id: string }) {
  const adapter = useAdapter()
  const { session } = useSessionState()
  const { data: invite } = useInvite(code)
  const { busy, signIn } = useLinkSignIn((provider) => adapter.team.signInToJoin(code, provider))
  if (!invite) return null
  if (!session) return <SignInToKeep busy={busy !== null} onSignIn={signIn} />
  // Somebody else's plays are only to watch.
  if (!invite.accepted) return null
  return (
    <WatchRow>
      <DownloadButton target={{ kind: 'play', id }} align="end" />
    </WatchRow>
  )
}
