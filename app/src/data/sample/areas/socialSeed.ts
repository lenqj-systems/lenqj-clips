/**
 * The Community area's sample content: this week's posted plays, last week's winners, the challenge, comments,
 * the people around them and the player's public page. Every name, number and title is made up; it mirrors the
 * design canvas (comments come from the same seeded generator as the boards). Written by a script; edit with care.
 */
import type { PlayKindId } from '../../../domain/types'
import type { SeedClip } from '../seedTypes'
import { pic } from '../seedTypes'

/** Someone who posts or comments but is not among the core's creators. */
export interface SeedPerson {
  id: string
  name: string
  followers: number
}

export const SOCIAL_PEOPLE: readonly SeedPerson[] = [
  { id: 'ashfall', name: 'ashfall', followers: 5100 },
  { id: 'h3x', name: 'h3x', followers: 3300 },
  { id: 'nyx', name: 'nyx', followers: 2700 },
  { id: 'tek', name: 'tek', followers: 2200 },
  { id: 'd4n', name: 'd4n', followers: 640 },
  { id: 'b0b', name: 'b0b', followers: 410 },
  { id: 'mihu', name: 'mihu', followers: 380 },
  { id: 'kapa', name: 'kapa', followers: 290 },
  { id: 'vortex', name: 'vortex', followers: 1200 },
  { id: 'sarm4', name: 'sarm4', followers: 150 },
]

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
export const POSTED_PLAYS: readonly { playId: string; views: number; rep: number; postedMinutesAgo: number }[] = [
  { playId: 'p6', views: 48000, rep: 6200, postedMinutesAgo: 2880 },
  { playId: 'm2', views: 31000, rep: 3900, postedMinutesAgo: 5760 },
  { playId: 'a1', views: 26000, rep: 3100, postedMinutesAgo: 8640 },
  { playId: 'p4', views: 21000, rep: 2400, postedMinutesAgo: 2880 },
  { playId: 'm1', views: 12000, rep: 1100, postedMinutesAgo: 5760 },
  { playId: 'o1', views: 9400, rep: 870, postedMinutesAgo: 10080 },
]

export const POSTED_MONTAGES: readonly { montageId: string; views: number; rep: number; postedMinutesAgo: number }[] = [
  { montageId: 'mt-vtg', views: 18000, rep: 2200, postedMinutesAgo: 2880 },
  { montageId: 'mt-mrg', views: 7900, rep: 640, postedMinutesAgo: 5760 },
]

/** The numbers the player shows on their page, over their last matches. */
export const PROFILE_STATS = { matches: 21, rating: 1.07, kd: 1.19, adr: 80, headshotPercent: 49, winPercent: 62 } as const

/** Comments under each clip, newest first. */
export const SOCIAL_COMMENTS: Readonly<Record<string, readonly { by: string; minutesAgo: number; text: string }[]>> = {
  t1: [{ by: 'd4n', minutesAgo: 2, text: 'that one tap through the smoke' }, { by: 'tek', minutesAgo: 40, text: 'smooth' }, { by: 'ashfall', minutesAgo: 60, text: 'the reload at the right time' }, { by: 'kapa', minutesAgo: 180, text: 'that spray transfer' }, { by: 'vortex', minutesAgo: 300, text: 'watched it five times, still clean' }, { by: 'm0rph', minutesAgo: 540, text: 'the jump spot is filthy' }, { by: 'nyx', minutesAgo: 1440, text: 'how did you hear the last one' }, { by: 'h3x', minutesAgo: 2880, text: 'crosshair was on their heads the whole time' }],
  t2: [{ by: 'ashfall', minutesAgo: 40, text: 'never in danger' }, { by: 'nyx', minutesAgo: 60, text: 'the walk before the peek' }, { by: 'zyr0', minutesAgo: 180, text: 'the timing on the second peek' }, { by: 'h3x', minutesAgo: 300, text: 'clean. nothing else to say' }, { by: 'tek', minutesAgo: 540, text: 'crosshair was on their heads the whole time' }, { by: 'm0rph', minutesAgo: 1440, text: 'that one tap through the smoke' }],
  t3: [{ by: 'nyx', minutesAgo: 2, text: 'the reload at the right time' }, { by: 'sarm4', minutesAgo: 14, text: 'they never saw it coming' }, { by: 'b0b', minutesAgo: 60, text: 'how did you hear the last one' }, { by: 'm0rph', minutesAgo: 300, text: 'this one deserves the top' }, { by: 'mihu', minutesAgo: 540, text: 'that one tap through the smoke' }, { by: 'h3x', minutesAgo: 2880, text: 'crosshair was on their heads the whole time' }],
  t4: [{ by: 'nyx', minutesAgo: 2, text: 'never in danger' }, { by: 'h3x', minutesAgo: 60, text: 'how did you hear the last one' }, { by: 'ashfall', minutesAgo: 180, text: 'save this for the montage' }, { by: 'vortex', minutesAgo: 300, text: 'the flick at the end is unreal' }, { by: 'kapa', minutesAgo: 540, text: 'they never saw it coming' }],
  t5: [{ by: 'zyr0', minutesAgo: 14, text: 'crosshair was on their heads the whole time' }, { by: 'h3x', minutesAgo: 60, text: 'the walk before the peek' }, { by: 'tek', minutesAgo: 300, text: 'smooth' }, { by: 'ashfall', minutesAgo: 540, text: 'this is why I stopped peeking there' }, { by: 'vortex', minutesAgo: 1440, text: 'this one deserves the top' }],
  t6: [{ by: 'ashfall', minutesAgo: 2, text: 'this is why I stopped peeking there' }, { by: 'nyx', minutesAgo: 14, text: 'the timing on the second peek' }, { by: 'd4n', minutesAgo: 60, text: 'the flick at the end is unreal' }, { by: 'tek', minutesAgo: 300, text: 'the walk before the peek' }, { by: 'vortex', minutesAgo: 1440, text: 'watched it five times, still clean' }],
  f1: [{ by: 'mihu', minutesAgo: 2, text: 'save this for the montage' }, { by: 'm0rph', minutesAgo: 40, text: 'the reload at the right time' }, { by: 'nyx', minutesAgo: 540, text: 'knew exactly where they were' }, { by: 'h3x', minutesAgo: 2880, text: 'that one tap through the smoke' }, { by: 'kapa', minutesAgo: 5760, text: 'no utility and still that calm' }, { by: 'zyr0', minutesAgo: 10080, text: 'never in danger' }],
  f2: [{ by: 'kapa', minutesAgo: 14, text: 'the reload at the right time' }, { by: 'm0rph', minutesAgo: 60, text: 'knew exactly where they were' }, { by: 'b0b', minutesAgo: 2880, text: 'this is why I stopped peeking there' }, { by: 'h3x', minutesAgo: 5760, text: 'clean. nothing else to say' }, { by: 'nyx', minutesAgo: 20160, text: 'the walk before the peek' }, { by: 'vortex', minutesAgo: 30240, text: 'the flick at the end is unreal' }],
  f3: [{ by: 'zyr0', minutesAgo: 40, text: 'this is why I stopped peeking there' }, { by: 'd4n', minutesAgo: 180, text: 'the jump spot is filthy' }, { by: 'h3x', minutesAgo: 300, text: 'this one deserves the top' }, { by: 'm0rph', minutesAgo: 540, text: 'crosshair was on their heads the whole time' }, { by: 'b0b', minutesAgo: 2880, text: 'no utility and still that calm' }, { by: 'vortex', minutesAgo: 5760, text: 'the timing on the second peek' }],
  f4: [{ by: 'nyx', minutesAgo: 2, text: 'watched it five times, still clean' }, { by: 'vortex', minutesAgo: 300, text: 'sound on for this one' }, { by: 'ashfall', minutesAgo: 540, text: 'crosshair was on their heads the whole time' }, { by: 'm0rph', minutesAgo: 5760, text: 'smooth' }, { by: 'sarm4', minutesAgo: 30240, text: 'that one tap through the smoke' }],
  f5: [{ by: 'h3x', minutesAgo: 14, text: 'the walk before the peek' }, { by: 'zyr0', minutesAgo: 40, text: 'crosshair was on their heads the whole time' }, { by: 'vortex', minutesAgo: 60, text: 'the reload at the right time' }, { by: 'b0b', minutesAgo: 1440, text: 'that spray transfer' }],
  n1: [{ by: 'kapa', minutesAgo: 2, text: 'sound on for this one' }, { by: 'mihu', minutesAgo: 14, text: 'clean. nothing else to say' }],
  n2: [{ by: 'd4n', minutesAgo: 2, text: 'the walk before the peek' }, { by: 'sarm4', minutesAgo: 14, text: 'crosshair was on their heads the whole time' }, { by: 'mihu', minutesAgo: 40, text: 'sound on for this one' }, { by: 'vortex', minutesAgo: 60, text: 'never in danger' }],
  n3: [{ by: 'vortex', minutesAgo: 2, text: 'the flick at the end is unreal' }, { by: 'mihu', minutesAgo: 14, text: 'how did you hear the last one' }, { by: 'kapa', minutesAgo: 60, text: 'smooth' }],
  n4: [{ by: 'b0b', minutesAgo: 2, text: 'that spray transfer' }, { by: 'h3x', minutesAgo: 14, text: 'never in danger' }],
  p1: [{ by: 'd4n', minutesAgo: 14, text: 'sound on for this one' }, { by: 'nyx', minutesAgo: 1440, text: 'this one deserves the top' }],
  p2: [{ by: 'nyx', minutesAgo: 180, text: 'that spray transfer' }, { by: 'h3x', minutesAgo: 1440, text: 'smooth' }],
  p3: [{ by: 'd4n', minutesAgo: 2, text: 'sound on for this one' }, { by: 'm0rph', minutesAgo: 60, text: 'they never saw it coming' }, { by: 'mihu', minutesAgo: 180, text: 'that spray transfer' }, { by: 'tek', minutesAgo: 1440, text: 'the flick at the end is unreal' }],
  p4: [{ by: 'b0b', minutesAgo: 14, text: 'sound on for this one' }, { by: 'd4n', minutesAgo: 60, text: 'never in danger' }, { by: 'mihu', minutesAgo: 540, text: 'they never saw it coming' }, { by: 'zyr0', minutesAgo: 1440, text: 'that spray transfer' }],
  p5: [{ by: 'mihu', minutesAgo: 180, text: 'that one tap through the smoke' }, { by: 'sarm4', minutesAgo: 1440, text: 'watched it five times, still clean' }],
  p6: [{ by: 'kapa', minutesAgo: 40, text: 'clean. nothing else to say' }, { by: 'sarm4', minutesAgo: 60, text: 'sound on for this one' }],
  p7: [{ by: 'vortex', minutesAgo: 14, text: 'this one deserves the top' }, { by: 'm0rph', minutesAgo: 540, text: 'they never saw it coming' }],
  w1: [{ by: 'h3x', minutesAgo: 14, text: 'save this for the montage' }, { by: 'ashfall', minutesAgo: 40, text: 'this one deserves the top' }, { by: 'kapa', minutesAgo: 60, text: 'sound on for this one' }, { by: 'b0b', minutesAgo: 1440, text: 'knew exactly where they were' }],
  w2: [{ by: 'mihu', minutesAgo: 2, text: 'that spray transfer' }, { by: 'tek', minutesAgo: 60, text: 'how did you hear the last one' }, { by: 'vortex', minutesAgo: 180, text: 'knew exactly where they were' }, { by: 'nyx', minutesAgo: 540, text: 'they never saw it coming' }, { by: 'b0b', minutesAgo: 2880, text: 'sound on for this one' }],
  w3: [{ by: 'mihu', minutesAgo: 2, text: 'how did you hear the last one' }, { by: 'tek', minutesAgo: 40, text: 'the walk before the peek' }, { by: 'h3x', minutesAgo: 60, text: 'crosshair was on their heads the whole time' }, { by: 'b0b', minutesAgo: 180, text: 'save this for the montage' }, { by: 'vortex', minutesAgo: 300, text: 'smooth' }, { by: 'd4n', minutesAgo: 540, text: 'the reload at the right time' }],
  w4: [{ by: 'tek', minutesAgo: 60, text: 'that spray transfer' }, { by: 'nyx', minutesAgo: 1440, text: 'this is why I stopped peeking there' }],
  w5: [{ by: 'tek', minutesAgo: 2, text: 'smooth' }, { by: 'mihu', minutesAgo: 14, text: 'the timing on the second peek' }, { by: 'zyr0', minutesAgo: 180, text: 'the walk before the peek' }, { by: 'nyx', minutesAgo: 2880, text: 'the jump spot is filthy' }],
  w6: [{ by: 'kapa', minutesAgo: 2, text: 'the timing on the second peek' }, { by: 'nyx', minutesAgo: 14, text: 'the jump spot is filthy' }, { by: 'sarm4', minutesAgo: 60, text: 'the walk before the peek' }, { by: 'b0b', minutesAgo: 540, text: 'that spray transfer' }],
  w7: [{ by: 'm0rph', minutesAgo: 14, text: 'the flick at the end is unreal' }, { by: 'h3x', minutesAgo: 60, text: 'sound on for this one' }, { by: 'tek', minutesAgo: 300, text: 'they never saw it coming' }],
  l1: [{ by: 'ashfall', minutesAgo: 14, text: 'this one deserves the top' }, { by: 'zyr0', minutesAgo: 60, text: 'this is why I stopped peeking there' }, { by: 'mihu', minutesAgo: 180, text: 'that spray transfer' }, { by: 'd4n', minutesAgo: 540, text: 'smooth' }, { by: 'nyx', minutesAgo: 1440, text: 'the flick at the end is unreal' }, { by: 'b0b', minutesAgo: 2880, text: 'no utility and still that calm' }, { by: 'm0rph', minutesAgo: 5760, text: 'never in danger' }],
  l2: [{ by: 'm0rph', minutesAgo: 60, text: 'that one tap through the smoke' }, { by: 'zyr0', minutesAgo: 180, text: 'knew exactly where they were' }, { by: 'kapa', minutesAgo: 540, text: 'that spray transfer' }, { by: 'tek', minutesAgo: 2880, text: 'smooth' }],
  l3: [{ by: 'nyx', minutesAgo: 2, text: 'how did you hear the last one' }, { by: 'd4n', minutesAgo: 14, text: 'that one tap through the smoke' }, { by: 'kapa', minutesAgo: 40, text: 'watched it five times, still clean' }, { by: 'm0rph', minutesAgo: 60, text: 'smooth' }, { by: 'tek', minutesAgo: 180, text: 'that spray transfer' }, { by: 'sarm4', minutesAgo: 300, text: 'knew exactly where they were' }, { by: 'zyr0', minutesAgo: 1440, text: 'the walk before the peek' }, { by: 'ashfall', minutesAgo: 2880, text: 'the jump spot is filthy' }],
  l4: [{ by: 'b0b', minutesAgo: 40, text: 'crosshair was on their heads the whole time' }, { by: 'mihu', minutesAgo: 60, text: 'this is why I stopped peeking there' }, { by: 'tek', minutesAgo: 180, text: 'sound on for this one' }, { by: 'm0rph', minutesAgo: 540, text: 'how did you hear the last one' }, { by: 'kapa', minutesAgo: 1440, text: 'the flick at the end is unreal' }, { by: 'sarm4', minutesAgo: 2880, text: 'knew exactly where they were' }],
  l5: [{ by: 'nyx', minutesAgo: 60, text: 'this is why I stopped peeking there' }, { by: 'm0rph', minutesAgo: 2880, text: 'how did you hear the last one' }],
  l6: [{ by: 'vortex', minutesAgo: 540, text: 'clean. nothing else to say' }, { by: 'ashfall', minutesAgo: 2880, text: 'watched it five times, still clean' }],
  e1: [{ by: 'zyr0', minutesAgo: 2, text: 'that one tap through the smoke' }, { by: 'tek', minutesAgo: 60, text: 'this is why I stopped peeking there' }, { by: 'ashfall', minutesAgo: 180, text: 'clean. nothing else to say' }, { by: 'kapa', minutesAgo: 300, text: 'that spray transfer' }],
  e2: [{ by: 'm0rph', minutesAgo: 40, text: 'watched it five times, still clean' }, { by: 'ashfall', minutesAgo: 60, text: 'save this for the montage' }, { by: 'sarm4', minutesAgo: 300, text: 'sound on for this one' }, { by: 'zyr0', minutesAgo: 540, text: 'how did you hear the last one' }],
  e3: [{ by: 'sarm4', minutesAgo: 2, text: 'no utility and still that calm' }, { by: 'zyr0', minutesAgo: 60, text: 'the flick at the end is unreal' }],
  k1: [{ by: 'tek', minutesAgo: 2, text: 'sound on for this one' }, { by: 'vortex', minutesAgo: 14, text: 'the flick at the end is unreal' }, { by: 'kapa', minutesAgo: 40, text: 'watched it five times, still clean' }, { by: 'h3x', minutesAgo: 60, text: 'smooth' }],
  k2: [{ by: 'zyr0', minutesAgo: 60, text: 'that spray transfer' }, { by: 'tek', minutesAgo: 300, text: 'the jump spot is filthy' }, { by: 'nyx', minutesAgo: 1440, text: 'they never saw it coming' }],
  k3: [{ by: 'd4n', minutesAgo: 14, text: 'the timing on the second peek' }, { by: 'sarm4', minutesAgo: 40, text: 'the jump spot is filthy' }, { by: 'h3x', minutesAgo: 180, text: 'watched it five times, still clean' }, { by: 'tek', minutesAgo: 300, text: 'the walk before the peek' }, { by: 'b0b', minutesAgo: 540, text: 'sound on for this one' }, { by: 'nyx', minutesAgo: 20160, text: 'clean. nothing else to say' }],
  k4: [{ by: 'kapa', minutesAgo: 2, text: 'crosshair was on their heads the whole time' }, { by: 'mihu', minutesAgo: 14, text: 'this is why I stopped peeking there' }, { by: 'b0b', minutesAgo: 40, text: 'knew exactly where they were' }, { by: 'tek', minutesAgo: 1440, text: 'the flick at the end is unreal' }, { by: 'd4n', minutesAgo: 5760, text: 'smooth' }, { by: 'h3x', minutesAgo: 10080, text: 'the reload at the right time' }],
  k5: [{ by: 'vortex', minutesAgo: 2, text: 'sound on for this one' }, { by: 'h3x', minutesAgo: 300, text: 'watched it five times, still clean' }, { by: 'b0b', minutesAgo: 1440, text: 'the walk before the peek' }, { by: 'mihu', minutesAgo: 2880, text: 'that spray transfer' }],
  k6: [{ by: 'sarm4', minutesAgo: 14, text: 'the walk before the peek' }, { by: 'b0b', minutesAgo: 10080, text: 'how did you hear the last one' }],
  k7: [{ by: 'ashfall', minutesAgo: 2, text: 'the jump spot is filthy' }, { by: 'tek', minutesAgo: 10080, text: 'crosshair was on their heads the whole time' }],
  k8: [{ by: 'h3x', minutesAgo: 14, text: 'the flick at the end is unreal' }, { by: 'zyr0', minutesAgo: 40, text: 'this is why I stopped peeking there' }, { by: 'm0rph', minutesAgo: 540, text: 'smooth' }, { by: 'kapa', minutesAgo: 5760, text: 'that spray transfer' }],
  k9: [{ by: 'h3x', minutesAgo: 14, text: 'the jump spot is filthy' }, { by: 'b0b', minutesAgo: 60, text: 'the timing on the second peek' }, { by: 'kapa', minutesAgo: 2880, text: 'this one deserves the top' }, { by: 'zyr0', minutesAgo: 10080, text: 'smooth' }],
  m2: [{ by: 'vortex', minutesAgo: 180, text: 'smooth' }, { by: 'h3x', minutesAgo: 300, text: 'how did you hear the last one' }],
  a1: [{ by: 'tek', minutesAgo: 2, text: 'they never saw it coming' }, { by: 'zyr0', minutesAgo: 40, text: 'sound on for this one' }, { by: 'vortex', minutesAgo: 180, text: 'the jump spot is filthy' }],
  m1: [{ by: 'kapa', minutesAgo: 14, text: 'the flick at the end is unreal' }, { by: 'nyx', minutesAgo: 40, text: 'clean. nothing else to say' }, { by: 'd4n', minutesAgo: 1440, text: 'this one deserves the top' }],
  o1: [{ by: 'zyr0', minutesAgo: 2, text: 'this is why I stopped peeking there' }, { by: 'd4n', minutesAgo: 14, text: 'they never saw it coming' }, { by: 'nyx', minutesAgo: 540, text: 'no utility and still that calm' }, { by: 'vortex', minutesAgo: 1440, text: 'the flick at the end is unreal' }],
  'mt-vtg': [{ by: 'ashfall', minutesAgo: 14, text: 'never in danger' }, { by: 'm0rph', minutesAgo: 60, text: 'they never saw it coming' }],
  'mt-mrg': [{ by: 'd4n', minutesAgo: 14, text: 'the walk before the peek' }, { by: 'ashfall', minutesAgo: 540, text: 'the flick at the end is unreal' }],
}
