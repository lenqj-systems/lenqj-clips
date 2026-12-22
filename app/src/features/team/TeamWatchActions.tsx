import type { ReactNode } from 'react'
import { pathTo } from '../../app/features'
import type { SlotProps } from '../../app/slots'
import { providers } from '../../config/providers'
import { useAdapter } from '../../data/hooks'
import { waitForJoin, waitForPlays } from '../../domain/team'
import type { ProviderId } from '../../domain/types'
import { DownloadButton } from '../../parts/DownloadButton'
import { PostButton } from '../../parts/PostButton'
import { Button } from '../../ui/Button'
import { useClaim, useCopiedLinks, useInvite, useLinkSignIn, useMatchTeam, useTeam, useTeamPosted } from './hooks'
import { readWatchKey, type WatchRef } from './items'
import { CopyLinkButton } from '../../ui/CopyLinkButton'
import styles from './TeamWatchActions.module.css'

/**
 * Under a video the player may only watch: what they can do instead. A teammate's play: send them
 * their link. A team montage: download and post it. On a link page: sign in to keep the plays.
 */
export default function TeamWatchActions({ item }: SlotProps['watchActions']) {
  const ref = readWatchKey(item.key)
  if (!ref) return null
  switch (ref.context.kind) {
    case 'demo':
      return <DemoActions matchId={ref.context.matchId} watching={ref} />
    case 'team':
      return <TeamActions watching={ref} />
    case 'claim':
      return <ClaimActions code={ref.context.code} watching={ref} />
    case 'join':
      return <JoinActions code={ref.context.code} watching={ref} />
  }
}

function Row({ note, children }: { note?: string; children?: ReactNode }) {
  return (
    <div className={styles.row}>
      {note && <p className={styles.note}>{note}</p>}
      {children}
    </div>
  )
}

/** A teammate's play or the team montage of one of the player's demos. */
function DemoActions({ matchId, watching }: { matchId: string; watching: WatchRef }) {
  const adapter = useAdapter()
  const { data: team } = useMatchTeam(matchId)
  const { markCopied, isCopied } = useCopiedLinks()
  const montage = team?.montage
  const [posted, toggle] = useTeamPosted(montage?.id ?? '', montage?.posted ?? false, (id, next) =>
    adapter.team.setDemoMontagePosted(id, next),
  )
  if (!team) return null

  if (watching.what === 'montage') {
    if (!montage) return null
    const waiting = team.mates.filter((mate) => !mate.onPlatform && mate.plays.length > 0).map((mate) => mate.name)
    return (
      <Row note={waiting.length ? waitForPlays(waiting) : undefined}>
        <DownloadButton target={{ kind: 'montage', id: montage.id }} align="end" />
        {!waiting.length && <PostButton posted={posted} onToggle={toggle} />}
      </Row>
    )
  }

  const mate = team.mates.find((m) => m.plays.some((play) => play.id === watching.playId))
  if (!mate) return null
  const claim = mate.claimCode
  if (mate.onPlatform || !claim) return <Row note={`${mate.name} has it.`} />
  return (
    <Row note={`Private until ${mate.name} posts it.`}>
      <CopyLinkButton
        copied={isCopied(claim)}
        url={pathTo('claim', { code: claim }) ?? '/'} onCopied={() => markCopied(claim)}
        what={`${mate.name}’s link`}
        label={`Copy ${mate.name}’s link`}
        size="md"
      />
    </Row>
  )
}

/** A teammate's play or a montage on the team's pages. */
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
      <Row note={waiting.length ? waitForJoin(waiting) : undefined}>
        <DownloadButton target={{ kind: 'montage', id: montage.id }} align="end" />
        {!waiting.length && <PostButton posted={posted} onToggle={toggle} />}
      </Row>
    )
  }

  const play = team.plays[watching.playId]
  const member = play ? team.members.find((m) => m.name === play.by) : undefined
  if (!member || member.you) return null
  const code = member.inviteCode
  if (member.status === 'joined' || !code) return <Row note={`${member.name} has it.`} />
  return (
    <Row note={`Private until ${member.name} joins.`}>
      <CopyLinkButton
        copied={isCopied(code)}
        url={pathTo('team-join', { code }) ?? '/'} onCopied={() => markCopied(code)}
        what={`${member.name}’s link`}
        label={`Copy ${member.name}’s link`}
        size="md"
      />
    </Row>
  )
}

/** Signing in from the viewer keeps the plays; then they can be downloaded, the montage posted. */
function ClaimActions({ code, watching }: { code: string; watching: WatchRef }) {
  const adapter = useAdapter()
  const { data: claim } = useClaim(code)
  const montageId = claim?.montage.id ?? ''
  const [posted, toggle] = useTeamPosted(montageId, claim?.montage.posted ?? false, (_id, next) =>
    adapter.team.setClaimMontagePosted(code, next),
  )
  const { busy, signIn } = useLinkSignIn((provider) => adapter.team.acceptClaim(code, provider))
  if (!claim) return null
  if (!claim.claimed) return <SignInToKeep busy={busy !== null} onSignIn={signIn} />
  if (watching.what === 'montage') {
    return (
      <Row>
        <DownloadButton target={{ kind: 'montage', id: montageId }} align="end" />
        <PostButton posted={posted} onToggle={toggle} />
      </Row>
    )
  }
  return (
    <Row>
      <DownloadButton target={{ kind: 'play', id: watching.playId }} align="end" />
    </Row>
  )
}

function JoinActions({ code, watching }: { code: string; watching: WatchRef }) {
  const adapter = useAdapter()
  const { data: invite } = useInvite(code)
  const { busy, signIn } = useLinkSignIn((provider) => adapter.team.acceptInvite(code, provider))
  if (!invite || watching.what !== 'play') return null
  if (!invite.accepted) return <SignInToKeep busy={busy !== null} onSignIn={signIn} />
  return (
    <Row>
      <DownloadButton target={{ kind: 'play', id: watching.playId }} align="end" />
    </Row>
  )
}

function SignInToKeep({ busy, onSignIn }: { busy: boolean; onSignIn: (provider: ProviderId) => void }) {
  const first = providers.list()[0]
  if (!first) return null
  return (
    <Row note="Sign in to keep it.">
      <Button variant="next" disabled={busy} onClick={() => onSignIn(first.id)}>
        {busy ? 'Signing in…' : first.signIn}
      </Button>
    </Row>
  )
}
