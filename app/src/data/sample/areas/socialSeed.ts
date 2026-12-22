/**
 * The Community area's sample content: this week's posted plays, last week's winners, the challenge,
 * the people around them and the player's public page. Every name, number and title is made up; it mirrors the
 * design canvas. Written by a script; edit with care.
 */
import type { PlayKindId } from '../../../domain/types'
import type { SeedClip } from '../seedTypes'
import { pic } from '../seedTypes'

/** What a player has won: a week's top for a kind of play, or a challenge. */
export type SeedWin = { kind: 'week'; playKind: PlayKindId; times: number } | { kind: 'challenge'; title: string; times: number }

export const SOCIAL_WINS: Readonly<Record<string, readonly SeedWin[]>> = {
  nocturne: [{ kind: 'week', playKind: 'ace', times: 2 }, { kind: 'week', playKind: 'awp', times: 1 }],
  kr4ken: [{ kind: 'week', playKind: 'clutch', times: 3 }],
  vanta: [{ kind: 'week', playKind: 'awp', times: 1 }],
  sl1ce: [{ kind: 'week', playKind: 'pistol', times: 2 }],
  m0rph: [{ kind: 'week', playKind: '4k', times: 1 }],
  h3x: [{ kind: 'week', playKind: 'pistol', times: 1 }],
  tek: [{ kind: 'week', playKind: 'knife', times: 1 }, { kind: 'challenge', title: 'Knife only', times: 1 }],
}

/** Clips posted besides the feed's: this week's, last week's winners, challenge entries and older ones. */
export const SOCIAL_CLIPS: readonly SeedClip[] = [
  { id: 'w1', kind: 'clip', title: 'AWP three on A before the bomb blew', creatorId: 'vanta', mapId: 'inferno', views: 402000, rep: 19600, durationSec: 17, picture: pic('c06', '45% 50%'), postedMinutesAgo: 2880 },
  { id: 'w2', kind: 'clip', title: '1v3 in the Anubis shadows', creatorId: 'ashfall', mapId: 'anubis', views: 288000, rep: 14300, durationSec: 26, picture: pic('c08', '55% 50%'), postedMinutesAgo: 5760 },
  { id: 'w3', kind: 'clip', title: 'Ace on B through the smoke', creatorId: 'm0rph', mapId: 'inferno', views: 251000, rep: 12800, durationSec: 24, picture: pic('c07', '60% 50%'), postedMinutesAgo: 1440 },
  { id: 'w4', kind: 'clip', title: 'Four through the hangar doors', creatorId: 'nyx', views: 176000, rep: 9400, durationSec: 19, picture: pic('c16', '50% 50%'), postedMinutesAgo: 4320 },
  { id: 'w5', kind: 'clip', title: 'Knife in the Overpass tunnel', creatorId: 'd4n', mapId: 'overpass', views: 131000, rep: 7100, durationSec: 12, picture: pic('c09', '45% 60%'), postedMinutesAgo: 7200 },
  { id: 'w6', kind: 'clip', title: '1v2 in the Mirage market, last bullet', creatorId: 'h3x', mapId: 'mirage', views: 96000, rep: 5200, durationSec: 21, picture: pic('c17', '50% 50%'), postedMinutesAgo: 2880 },
  { id: 'w7', kind: 'clip', title: 'USP-S four on the pistol round', creatorId: 'nyx', mapId: 'inferno', views: 72000, rep: 3800, durationSec: 18, picture: pic('c02', '45% 50%'), postedMinutesAgo: 8640 },
  { id: 'l1', kind: 'clip', title: 'Ace in the Inferno square', creatorId: 'nocturne', mapId: 'inferno', views: 1400000, rep: 58300, durationSec: 27, picture: pic('c02', '55% 50%'), postedMinutesAgo: 10080 },
  { id: 'l2', kind: 'clip', title: '4K on the Overpass walkway', creatorId: 'm0rph', mapId: 'overpass', views: 512000, rep: 21100, durationSec: 20, picture: pic('c10', '50% 50%'), postedMinutesAgo: 10080 },
  { id: 'l3', kind: 'clip', title: '1v4 with the M4 on Anubis', creatorId: 'kr4ken', mapId: 'anubis', views: 1100000, rep: 47200, durationSec: 31, picture: pic('c03', '60% 50%'), postedMinutesAgo: 10080 },
  { id: 'l4', kind: 'clip', title: 'AWP three from Mirage window', creatorId: 'vanta', mapId: 'mirage', views: 466000, rep: 19300, durationSec: 16, picture: pic('c14', '22% 50%'), postedMinutesAgo: 10080 },
  { id: 'l5', kind: 'clip', title: 'Glock 3K down the Overpass tunnel', creatorId: 'h3x', mapId: 'overpass', views: 204000, rep: 8200, durationSec: 15, picture: pic('c09', '45% 50%'), postedMinutesAgo: 10080 },
  { id: 'l6', kind: 'clip', title: 'Knife behind the pillar', creatorId: 'tek', mapId: 'anubis', views: 158000, rep: 6400, durationSec: 11, picture: pic('x08', '55% 50%'), postedMinutesAgo: 10080 },
  { id: 'e1', kind: 'clip', title: 'AWP double through the Mirage smoke', creatorId: 'zyr0', mapId: 'mirage', views: 38000, rep: 9800, durationSec: 13, picture: pic('c14', '60% 50%'), postedMinutesAgo: 1440 },
  { id: 'e2', kind: 'clip', title: 'Noscope in the Anubis shadows', creatorId: 'tek', mapId: 'anubis', views: 24000, rep: 7400, durationSec: 9, picture: pic('x08', '40% 50%'), postedMinutesAgo: 2880 },
  { id: 'e3', kind: 'clip', title: 'Three in the hangar', creatorId: 'b0b', views: 17000, rep: 5100, durationSec: 15, picture: pic('c16', '50% 50%'), postedMinutesAgo: 4320 },
  { id: 'k1', kind: 'clip', title: '1v3 on Inferno, the last one through the arch', creatorId: 'kr4ken', mapId: 'inferno', views: 930000, rep: 18200, durationSec: 34, picture: pic('c07', '60% 50%'), postedMinutesAgo: 20160 },
  { id: 'k2', kind: 'clip', title: '1v2 in the Overpass tunnel', creatorId: 'kr4ken', mapId: 'overpass', views: 610000, rep: 9600, durationSec: 27, picture: pic('c09', '40% 50%'), postedMinutesAgo: 30240 },
  { id: 'k3', kind: 'clip', title: 'Clutch on A, two left', creatorId: 'kr4ken', views: 540000, rep: 12400, durationSec: 29, picture: pic('c15', '30% 50%'), postedMinutesAgo: 43200 },
  { id: 'k4', kind: 'clip', title: 'AWP two through the Inferno square', creatorId: 'nocturne', mapId: 'inferno', views: 1200000, rep: 22800, durationSec: 18, picture: pic('c02', '62% 50%'), postedMinutesAgo: 20160 },
  { id: 'k5', kind: 'clip', title: 'Flick on the Anubis canal', creatorId: 'nocturne', mapId: 'anubis', views: 870000, rep: 15100, durationSec: 12, picture: pic('x08', '60% 50%'), postedMinutesAgo: 30240 },
  { id: 'k6', kind: 'clip', title: 'Deagle two in the Mirage market', creatorId: 'vanta', mapId: 'mirage', views: 380000, rep: 8800, durationSec: 14, picture: pic('c17', '40% 50%'), postedMinutesAgo: 20160 },
  { id: 'k7', kind: 'clip', title: 'Three in a row at the Inferno door', creatorId: 'vanta', mapId: 'inferno', views: 295000, rep: 7300, durationSec: 16, picture: pic('c05', '55% 50%'), postedMinutesAgo: 43200 },
  { id: 'k8', kind: 'clip', title: 'USP-S four on Ancient, pistol round', creatorId: 'sl1ce', mapId: 'ancient', views: 240000, rep: 6100, durationSec: 21, picture: pic('c18', '60% 50%'), postedMinutesAgo: 20160 },
  { id: 'k9', kind: 'clip', title: 'Knife through the market', creatorId: 'sl1ce', mapId: 'mirage', views: 410000, rep: 9900, durationSec: 13, picture: pic('c17', '50% 50%'), postedMinutesAgo: 30240 },
]

/** This week's posted plays and the kinds each counts under; "p6" is the player's own. */
export const WEEK: Readonly<Record<string, readonly PlayKindId[]>> = {
  t1: ['clutch'],
  t2: ['pistol', '4k'],
  t3: ['ace', 'awp'],
  t4: ['clutch', 'knife'],
  t5: ['4k'],
  t6: ['awp'],
  w1: ['awp'],
  w2: ['clutch'],
  w3: ['ace'],
  w4: ['4k'],
  w5: ['knife'],
  w6: ['clutch'],
  w7: ['pistol', '4k'],
  p6: ['ace'],
}

/** Last week's winners, one per kind of play. */
export const LAST_WEEK: readonly { playKind: PlayKindId; clipId: string }[] = [
  { playKind: 'ace', clipId: 'l1' },
  { playKind: '4k', clipId: 'l2' },
  { playKind: 'clutch', clipId: 'l3' },
  { playKind: 'awp', clipId: 'l4' },
  { playKind: 'pistol', clipId: 'l5' },
  { playKind: 'knife', clipId: 'l6' },
]

export const CHALLENGE = {
  id: 'awp-only',
  title: 'AWP only',
  rule: 'Your best play where every kill is with the AWP.',
  playKind: 'awp',
  /** "3 days left". */
  endsInMinutes: 3 * 1440 + 9 * 60,
  entries: 214,
  entryIds: ['t3', 't6', 'w1', 'e1', 'e2', 'e3'],
  last: { title: 'Knife only', winnerId: 'tek', clipId: 'l6' },
} as const

/** The player's plays and montages posted to the community, with what they gathered. */
/** The numbers the player shows on their page, over their last matches. */
export const PROFILE_STATS = { matches: 21, rating: 1.07, kd: 1.19, adr: 80, headshotPercent: 49, winPercent: 62 } as const
