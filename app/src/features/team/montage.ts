import { count, shortDate } from '../../domain/format'
import { cutPoints } from '../../domain/library'
import type { Team, TeamMontage } from '../../domain/team'
import type { ViewerItem } from '../../viewer/types'
import { watchMontageItem } from './items'

function sameDay(iso: string, now: number): boolean {
  return iso.slice(0, 10) === new Date(now).toISOString().slice(0, 10)
}

/** "Made today", "Made 29 Nov", "Posted 17 Nov", or "Cutting…" while it is being made. */
export function madeLine(montage: Pick<TeamMontage, 'status' | 'madeAt' | 'posted' | 'postedAt'>, now = Date.now()): string {
  if (montage.status === 'cutting') return 'Cutting…'
  const [verb, at] = montage.posted && montage.postedAt ? ['Posted', montage.postedAt] : ['Made', montage.madeAt]
  return `${verb} ${sameDay(at, now) ? 'today' : shortDate(at)}`
}

/** "10 plays" and "Made today": what a card says; the faces on its picture say who is in it. */
export function montageFacts(montage: TeamMontage, now = Date.now()): string[] {
  return [count(montage.playIds.length, 'play'), madeLine(montage, now)]
}

/** Who is in a team montage, as faces: the team's members in its order. */
export function montagePeople(team: Pick<Team, 'members'>, montage: Pick<TeamMontage, 'players'>) {
  return team.members.filter((member) => montage.players.includes(member.name))
}

/** The marks on a team montage's line: where one play ends and the next begins. */
export function montageCuts(team: Pick<Team, 'plays'>, montage: Pick<TeamMontage, 'playIds'>): number[] {
  return cutPoints(montage.playIds.flatMap((id) => team.plays[id] ?? []))
}

/** A team montage in the viewer: the player watches, downloads and posts it from there. */
export function teamMontageItem(team: Pick<Team, 'name'>, montage: TeamMontage): ViewerItem {
  return watchMontageItem(
    {
      id: montage.id,
      title: montage.title,
      picture: montage.picture,
      durationSec: montage.durationSec,
      playCount: montage.playIds.length,
      name: team.name,
      players: montage.players.length,
      facts: [count(montage.matchIds.length, 'match', 'matches'), madeLine(montage)],
    },
    { kind: 'team' },
  )
}
