import { pathTo } from '../../app/features'
import { useSessionState } from '../../app/session'
import type { SlotProps } from '../../app/slots'
import { useAdapter } from '../../data/hooks'
import { playersWaiting, waitForPlays } from '../../domain/teammates'
import { DownloadButton } from '../../parts/DownloadButton'
import { PostButton } from '../../parts/PostButton'
import { CopyLinkButton } from '../../ui/CopyLinkButton'
import { useClaim, useCopiedLinks, useLinkSignIn, useMatchTeam, useTeamPosted } from './hooks'
import { readWatchKey, type WatchRef } from './items'
import { SignInToKeep, WatchRow } from './parts/WatchParts'

/**
 * Under a teammate's play from one of the player's demos: send them their link. Under the team montage:
 * download and post it. Under a play on a teammate's link page: sign in to keep it.
 */
export default function MateWatchActions({ item }: SlotProps['watchActions']) {
  const ref = readWatchKey(item.key)
  if (ref?.context.kind === 'demo') return <DemoActions matchId={ref.context.matchId} watching={ref} />
  if (ref?.context.kind === 'claim') return <ClaimActions code={ref.context.code} watching={ref} />
  return null
}

function DemoActions({ matchId, watching }: { matchId: string; watching: WatchRef }) {
  const adapter = useAdapter()
  const { data: team } = useMatchTeam(matchId)
  const { markCopied, isCopied } = useCopiedLinks()
  const montage = team?.montage
  const [posted, toggle] = useTeamPosted(montage?.id ?? '', montage?.posted ?? false, (id, next) => adapter.teammates.setMontagePosted(id, next))
  if (!team) return null

  if (watching.what === 'montage') {
    if (!montage) return null
    const waiting = playersWaiting(team.mates)
    return (
      <WatchRow note={waitForPlays(waiting)}>
        <DownloadButton target={{ kind: 'montage', id: montage.id }} video={montage.video} align="end" />
        {!waiting.length && <PostButton posted={posted} onToggle={toggle} />}
      </WatchRow>
    )
  }

  const mate = team.mates.find((one) => one.plays.some((play) => play.id === watching.playId))
  if (!mate) return null
  const claim = mate.claimCode
  if (mate.onPlatform || !claim) return <WatchRow note={`${mate.name} has it`} />
  return (
    <WatchRow note={`Private until ${mate.name} posts it`}>
      <CopyLinkButton
        copied={isCopied(claim)}
        url={pathTo('claim', { code: claim }) ?? '/'}
        onCopied={() => markCopied(claim)}
        what={`${mate.name}’s link`}
        label={`Copy ${mate.name}’s link`}
        size="md"
      />
    </WatchRow>
  )
}

/** Signing in from the viewer keeps the plays; then they can be downloaded, the montage posted. */
function ClaimActions({ code, watching }: { code: string; watching: WatchRef }) {
  const adapter = useAdapter()
  const { session } = useSessionState()
  const { data: claim } = useClaim(code)
  const montage = claim?.montage
  const [posted, toggle] = useTeamPosted(montage?.id ?? '', montage?.posted ?? false, (id, next) => adapter.teammates.setMontagePosted(id, next))
  const { busy, signIn } = useLinkSignIn((provider) => adapter.teammates.acceptClaim(code, provider))

  if (claim?.state === 'open') {
    // Someone who is signed in already, and is not the player in the demo.
    if (session) return <WatchRow note={`Private until ${claim.name} posts it`} />
    return <SignInToKeep busy={busy !== null} onSignIn={signIn} />
  }
  if (claim?.state !== 'yours') return null

  if (watching.what === 'play') {
    const play = claim.plays.find((one) => one.id === watching.playId)
    return (
      <WatchRow>
        <DownloadButton target={{ kind: 'play', id: watching.playId }} video={play?.video} align="end" />
      </WatchRow>
    )
  }
  if (!montage) return null
  return (
    <WatchRow>
      <DownloadButton target={{ kind: 'montage', id: montage.id }} video={montage.video} align="end" />
      <PostButton posted={posted} onToggle={toggle} />
    </WatchRow>
  )
}
