import { pathTo } from '../../app/features'
import type { SlotProps } from '../../app/slots'
import { useAdapter } from '../../data/hooks'
import { waitForJoin } from '../../domain/team'
import { DownloadButton } from '../../parts/DownloadButton'
import { PostButton } from '../../parts/PostButton'
import { CopyLinkButton } from '../../ui/CopyLinkButton'
import { useCopiedLinks, useInvite, useLinkSignIn, useTeam, useTeamPosted } from './hooks'
import { readWatchKey, type WatchRef } from './items'
import { SignInToKeep, WatchRow } from './parts/WatchParts'

/**
 * Under a video on the team's pages. A teammate's play: send them their invite. A team montage: download
 * and post it. A play on an invite: sign in to keep it.
 */
export default function TeamWatchActions({ item }: SlotProps['watchActions']) {
  const ref = readWatchKey(item.key)
  if (ref?.context.kind === 'team') return <TeamActions watching={ref} />
  if (ref?.context.kind === 'join') return <JoinActions code={ref.context.code} watching={ref} />
  return null
}

function TeamActions({ watching }: { watching: WatchRef }) {
  const adapter = useAdapter()
  const { data: team } = useTeam()
  const { markCopied, isCopied } = useCopiedLinks()
  const montage = watching.what === 'montage' ? team?.montages.find((m) => m.id === watching.montageId) : undefined
  const [posted, toggle] = useTeamPosted(montage?.id ?? '', montage?.posted ?? false, (id, next) =>
    adapter.team.setTeamMontagePosted(id, next),
  )
  if (!team) return null

  if (watching.what === 'montage') {
    if (!montage || montage.status !== 'ready') return null
    const invited = new Set(team.members.filter((m) => m.status === 'invited').map((m) => m.name))
    const waiting = montage.players.filter((name) => invited.has(name))
    return (
      <WatchRow note={waiting.length ? waitForJoin(waiting) : undefined}>
        <DownloadButton target={{ kind: 'montage', id: montage.id }} align="end" />
        {!waiting.length && <PostButton posted={posted} onToggle={toggle} />}
      </WatchRow>
    )
  }

  const play = team.plays[watching.playId]
  const member = play ? team.members.find((m) => m.name === play.by) : undefined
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

function JoinActions({ code, watching }: { code: string; watching: WatchRef }) {
  const adapter = useAdapter()
  const { data: invite } = useInvite(code)
  const { busy, signIn } = useLinkSignIn((provider) => adapter.team.acceptInvite(code, provider))
  if (!invite || watching.what !== 'play') return null
  if (!invite.accepted) return <SignInToKeep busy={busy !== null} onSignIn={signIn} />
  return (
    <WatchRow>
      <DownloadButton target={{ kind: 'play', id: watching.playId }} align="end" />
    </WatchRow>
  )
}
