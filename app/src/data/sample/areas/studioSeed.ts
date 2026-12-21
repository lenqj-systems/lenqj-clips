import type { Loadout } from '../../../domain/studio'
import type { Picture, Play } from '../../../domain/types'
import { pic } from '../seedTypes'

/** A match's kills as the sample keeps them; see studioKills.ts. */
export interface SeedMatchKills {
  /** Each round's side, 'C' or 'T'. */
  sides: string
  weapons: readonly string[]
  victims: readonly string[]
  areas: readonly string[]
  /** [won, play id or '', kills]; a kill is [weapon, victim, headshot, area, x?, y?]. */
  rounds: readonly (readonly [number, string, readonly (readonly number[])[]])[]
}

/** What an edit can ask for in one spot, and which plays can fill it. CS2's; another game brings its own. */
export interface EditKind {
  label: string
  noun: readonly [string, string]
  fits(play: Play): boolean
}

export const EDIT_KINDS = {
  multi: { label: 'Multi-kill', noun: ['multi-kill', 'multi-kills'], fits: (p) => p.kills >= 3 },
  ace: { label: 'Ace', noun: ['ace', 'aces'], fits: (p) => p.kinds.includes('ace') },
  clutch: { label: 'Clutch', noun: ['clutch', 'clutches'], fits: (p) => p.kinds.includes('clutch') },
  awp: { label: 'AWP', noun: ['AWP play', 'AWP plays'], fits: (p) => p.kinds.includes('awp') },
  pistol: { label: 'Pistol', noun: ['pistol play', 'pistol plays'], fits: (p) => p.kinds.includes('pistol') },
  noscope: { label: 'Noscope', noun: ['noscope', 'noscopes'], fits: (p) => p.tag === 'Noscope' },
} satisfies Record<string, EditKind>

export type EditKindId = keyof typeof EDIT_KINDS

export interface SeedEdit {
  id: string
  name: string
  genre: string
  bpm: number
  lengthSec: number
  picture: Picture
  slots: readonly EditKindId[]
}

export const SAMPLE_EDITS: readonly SeedEdit[] = [
  {
    id: 'redline',
    name: 'Redline',
    genre: 'Phonk',
    bpm: 140,
    lengthSec: 30,
    picture: pic('c04', '62% 50%'),
    slots: ['multi', 'multi', 'awp', 'multi', 'clutch', 'multi', 'ace'],
  },
  {
    id: 'cold',
    name: 'Cold open',
    genre: 'Drum and bass',
    bpm: 174,
    lengthSec: 45,
    picture: pic('c16'),
    slots: ['awp', 'awp', 'multi', 'clutch', 'multi', 'multi', 'ace', 'ace'],
  },
  {
    id: 'last',
    name: 'Last alive',
    genre: 'Hip-hop',
    bpm: 92,
    lengthSec: 40,
    picture: pic('c08'),
    slots: ['clutch', 'clutch', 'clutch', 'clutch', 'clutch'],
  },
  { id: 'long', name: 'Long range', genre: 'Trap', bpm: 150, lengthSec: 25, picture: pic('c14', '22% 50%'), slots: ['awp', 'awp', 'awp'] },
  {
    id: 'onetap',
    name: 'One tap',
    genre: 'Synthwave',
    bpm: 118,
    lengthSec: 28,
    picture: pic('c05', '60% 50%'),
    slots: ['pistol', 'pistol', 'pistol', 'pistol'],
  },
  { id: 'blind', name: 'Blind luck', genre: 'Metal', bpm: 160, lengthSec: 20, picture: pic('c03', '70% 50%'), slots: ['noscope', 'noscope', 'noscope'] },
]

/** Music for montages and cuts; the first is where a new one starts. */
export const SAMPLE_MUSIC = [
  { id: 'phonk', name: 'Phonk' },
  { id: 'dnb', name: 'Drum and bass' },
  { id: 'hiphop', name: 'Hip-hop' },
  { id: 'none', name: 'No music' },
] as const

/** Every skin the sample offers; the first option of a slot is the game's own. */
export const SAMPLE_LOADOUT_GROUPS: Loadout['groups'] = [
  {
    name: 'Agents',
    slots: [
      { id: 'ct', name: 'CT agent', options: ['Default', '3rd Commando Company | KSK', 'Special Agent Ava | FBI', 'Lt. Commander Ricksaw | NSWC SEAL'] },
      { id: 't', name: 'T agent', options: ['Default', 'Number K | The Professionals', 'Sir Bloody Darryl | The Professionals', 'The Elite Mr. Muhlik | Elite Crew'] },
    ],
  },
  {
    name: 'Knife and gloves',
    slots: [
      { id: 'knife', name: 'Knife', options: ['Default', 'Navaja · Blue Steel', 'Karambit · Doppler', 'Butterfly · Fade', 'Talon · Marble Fade'] },
      { id: 'gloves', name: 'Gloves', options: ['Default', 'Sport Gloves · Vice', 'Specialist Gloves · Crimson Kimono', 'Driver Gloves · King Snake'] },
    ],
  },
  {
    name: 'Rifles',
    slots: [
      { id: 'ak', name: 'AK-47', options: ['Default', 'Redline', 'Vulcan', 'Asiimov', 'Bloodsport', 'Neon Rider'] },
      { id: 'm4s', name: 'M4A1-S', options: ['Default', 'Printstream', 'Hyper Beast', 'Decimator', 'Golden Coil'] },
      { id: 'm4', name: 'M4A4', options: ['Default', 'Asiimov', 'The Emperor', 'Neo-Noir', 'Desolate Space'] },
      { id: 'awp', name: 'AWP', options: ['Default', 'Asiimov', 'Hyper Beast', 'Neo-Noir', 'Wildfire'] },
    ],
  },
  {
    name: 'Pistols',
    slots: [
      { id: 'deagle', name: 'Desert Eagle', options: ['Default', 'Blaze', 'Printstream', 'Code Red', 'Kumicho Dragon'] },
      { id: 'usp', name: 'USP-S', options: ['Default', 'Kill Confirmed', 'Neo-Noir', 'Printstream', 'Orion'] },
      { id: 'glock', name: 'Glock-18', options: ['Default', 'Fade', 'Water Elemental', 'Vogue', 'Neo-Noir'] },
    ],
  },
]

/** The sample player's picks. */
export const SAMPLE_LOADOUT_PICKS: Loadout['picks'] = {
  ct: '3rd Commando Company | KSK',
  t: 'Number K | The Professionals',
  knife: 'Navaja · Blue Steel',
  ak: 'Redline',
  awp: 'Asiimov',
}

/** A track's loudness for the waveform: the same bars every time for the same edit. */
export function waveOf(id: string, bars = 96): number[] {
  let seed = [...id].reduce((hash, char) => (hash * 31 + char.charCodeAt(0)) >>> 0, 7)
  const next = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 2 ** 32
  }
  return Array.from({ length: bars }, (_, i) => {
    const beat = i % 8 === 0 ? 0.35 : 0
    return Math.min(1, 0.22 + next() * 0.45 + beat + 0.15 * Math.sin(i / 5))
  })
}
