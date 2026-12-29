import { pathTo } from '../../app/features'
import { count, shortDate } from '../../domain/format'
import { cutPoints } from '../../domain/library'
import { montagePlays, yourName, type AwaitedPlayer, type Team, type TeamMember, type TeamMontage } from '../../domain/team'
import { waitForPlays } from '../../domain/teammates'
import { postedLine } from '../../parts/usePosted'
import { montageWork } from '../../parts/workStage'
import type { ViewerItem } from '../../viewer/types'
import { watchMontageItem } from './items'

function sameDay(iso: string, now: number): boolean {
  return iso.slice(0, 10) === new Date(now).toISOString().slice(0, 10)
}

/** "Made today", "Made 29 Nov" or "Posted 17 Nov". */
export function madeLine({ madeAt, postedAt }: Pick<TeamMontage, 'madeAt' | 'postedAt'>, now = Date.now()): string {
  const [verb, at] = postedAt ? ['Posted', postedAt] : ['Made', madeAt]
  return `${verb} ${sameDay(at, now) ? 'today' : shortDate(at)}`
}

/** "10 plays" and "Made today", or how far it is: what a card says. The faces on its picture say who is in it. */
export function montageFacts(montage: TeamMontage, now = Date.now()): [plays: string, standing: string] {
  const { status } = montage
  return [count(montage.playIds.length, 'play'), status.kind === 'ready' ? madeLine(montage, now) : montageWork(status, 'team').line]
}

/** Who is in a team montage, as faces: the team's members in its order, then whoever else played with them. */
export function montagePeople(team: Pick<Team, 'members'>, montage: Pick<TeamMontage, 'players'>): Pick<TeamMember, 'name' | 'avatar'>[] {
  const members = team.members.filter(({ name }) => montage.players.includes(name))
  const others = montage.players.filter((name) => !members.some((member) => member.name === name))
  return [...members, ...others.map((name) => ({ name }))]
}

/** The marks on a team montage's line: where one play ends and the next begins. None when the page does not have all of its plays. */
export function montageCuts(team: Pick<Team, 'plays'>, montage: Pick<TeamMontage, 'playIds'>): number[] {
  const plays = montage.playIds.flatMap((id) => team.plays[id] ?? [])
  return plays.length === montage.playIds.length ? cutPoints(plays) : []
}

/** Whose video it is: posting it is up to them. */
export function isYours(team: Pick<Team, 'members'>, montage: Pick<TeamMontage, 'by'>): boolean {
  return montage.by === yourName(team)
}

/** Under its buttons: who can see it, or what it waits for. */
export function postingLine(montage: Pick<TeamMontage, 'by' | 'waitsFor'>, { yours, posted }: { yours: boolean; posted: boolean }): string {
  if (!yours) return posted ? `${montage.by} posted it` : `Only ${montage.by} can post it`
  return montage.waitsFor.length > 0 ? waitForPlays(montage.waitsFor.map(({ name }) => name)) : postedLine(posted)
}

/** What to send whom, so a montage can be posted: an invite to those who were asked into the team, their plays to the others. */
export function linksToSend({ members }: Pick<Team, 'members'>, waitsFor: readonly AwaitedPlayer[]): { name: string; path: string }[] {
  return waitsFor.flatMap(({ name, claimCode }) => {
    const inviteCode = members.find((member) => member.name === name)?.inviteCode
    const path = inviteCode ? pathTo('team-join', { code: inviteCode }) : claimCode ? pathTo('claim', { code: claimCode }) : undefined
    return path ? [{ name, path }] : []
  })
}

/**
 * The match whose montage can be made again without the players this one waits for, who may never come. None when too
 * few of the team have plays in it, or when there is such a montage already.
 */
export function matchWithoutThem(team: Pick<Team, 'members' | 'plays' | 'matches' | 'montages'>, montage: Pick<TeamMontage, 'matchIds' | 'waitsFor'>): string | undefined {
  const [matchId, another] = montage.matchIds
  const match = another === undefined ? team.matches.find((one) => one.matchId === matchId) : undefined
  if (!match || montage.waitsFor.length === 0 || montagePlays(team, match).length === 0) return undefined
  const there = team.montages.some(({ matchIds, waitsFor }) => waitsFor.length === 0 && matchIds.length === 1 && matchIds[0] === matchId)
  return there ? undefined : matchId
}

/** A team montage in the viewer: the player watches, downloads and posts it from there. */
export function teamMontageItem(team: Pick<Team, 'name'>, montage: TeamMontage): ViewerItem {
  const { status } = montage
  return watchMontageItem(
    {
      id: montage.id,
      title: montage.title,
      picture: montage.picture,
      video: status.kind === 'ready' ? status.video : undefined,
      durationSec: montage.durationSec,
      playCount: montage.playIds.length,
      name: team.name,
      players: montage.players.length,
      facts: [count(montage.matchIds.length, 'match', 'matches'), madeLine(montage)],
    },
    { kind: 'team' },
  )
}
