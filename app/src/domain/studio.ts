// The server reads this file as it is, so it names the one it needs in full (server/src/contract.ts).
import { list, type Fact } from './format.ts'
import type { Picture, Play, VideoFiles } from './types'

/**
 * Studio: videos the player makes from their own plays. Everything here is the shape the server
 * answers with; the screens never work out which plays fill an edit or what a video costs.
 */

/** Which video a screen is about. The server finds its plays or kills from this. */
export type VideoRef =
  | { kind: 'play'; playId: string }
  /** A match's automatic montage. */
  | { kind: 'montage'; montageId: string }
  /** An edit: a track filled with the player's plays. */
  | { kind: 'edit'; editId: string }
  /** The montage being built in Studio, from the plays picked there. */
  | { kind: 'mix' }
  /** Kills picked from one match. */
  | { kind: 'cut'; matchId: string }

// ---------------------------------------------------------------- montages the player puts together

/** How many plays a montage can hold. */
export const MONTAGE_PLAYS = { min: 2, max: 20 } as const
export const LONGEST_MONTAGE_NAME = 60

/** Where a montage is on its way. It can be watched once it is ready. */
export type MontageStatus =
  | { kind: 'waiting'; ahead: number }
  | { kind: 'making' }
  | { kind: 'failed' }
  | { kind: 'ready'; posted: boolean; video?: VideoFiles }

/** A montage the player put together themselves, from plays of any of their matches. */
export interface OwnMontage {
  id: string
  title: string
  /** Its plays, in the order they come. */
  playIds: readonly string[]
  picture: Picture
  durationSec: number
  /** When the player asked for it. */
  madeAt: string
  status: MontageStatus
}

/** What a montage is called when its player gives it no name, by its biggest plays: "Ace, 4K, and 1v3 montage". */
export function montageName(plays: readonly Pick<Play, 'tag' | 'kills'>[]): string {
  const tags = new Set([...plays].sort((a, b) => b.kills - a.kills).map((play) => play.tag))
  return `${list([...tags].slice(0, 3))} montage`
}

/** The intro and the outro around a montage's plays, in seconds (engine/match_video.py). */
const AROUND_THE_PLAYS = 9

/** How long a montage of plays this long comes out. */
export function montageLength(plays: readonly number[]): number {
  return plays.reduce((sum, seconds) => sum + seconds, AROUND_THE_PLAYS)
}

// ---------------------------------------------------------------- the look of a video

export type StyleId = 'clean' | 'played' | 'cinematic'
export type LookId = 'natural' | 'warm' | 'cold' | 'punchy' | 'mono'

export interface VideoSettings {
  feed: 'all' | 'mine' | 'off'
  hud: 'all' | 'min' | 'off'
  cross: 'mine' | 'dot' | 'none'
  plate: 'on' | 'off'
  music: 'kills' | 'off'
  look: LookId
  view: 'first' | 'third'
  intro: 'fly' | 'off'
  slow: 'last' | 'every' | 'off'
  sound: 'full' | 'low' | 'off'
  skins: 'played' | 'mine'
}

export type SettingKey = keyof VideoSettings

/** The settings a style sets; the rest stay as they are. */
export type StylePreset = Pick<VideoSettings, 'feed' | 'hud' | 'cross' | 'plate' | 'music' | 'look'>

export interface StyleDefinition {
  id: StyleId
  name: string
  line: string
  settings: StylePreset
}

export const STYLES: readonly StyleDefinition[] = [
  {
    id: 'clean',
    name: 'Clean',
    line: 'Your kills, your crosshair, a slim HUD',
    settings: { feed: 'mine', hud: 'min', cross: 'mine', plate: 'on', music: 'kills', look: 'natural' },
  },
  {
    id: 'played',
    name: 'As played',
    line: 'Exactly what you saw',
    settings: { feed: 'all', hud: 'all', cross: 'mine', plate: 'off', music: 'off', look: 'natural' },
  },
  {
    id: 'cinematic',
    name: 'Cinematic',
    line: 'No HUD, warm colour, music on every kill',
    settings: { feed: 'off', hud: 'off', cross: 'none', plate: 'on', music: 'kills', look: 'warm' },
  },
]

const STYLE_KEYS = ['feed', 'hud', 'cross', 'plate', 'music', 'look'] as const

/** The style these settings match, or undefined for the player's own mix. */
export function styleOf(settings: VideoSettings): StyleId | undefined {
  return STYLES.find((style) => STYLE_KEYS.every((key) => settings[key] === style.settings[key]))?.id
}

/** One setting as a row of choices. Values are the setting's own (see VideoSettings). */
export interface SettingGroup {
  key: SettingKey
  name: string
  options: readonly { value: string; label: string }[]
}

function group<K extends SettingKey>(key: K, name: string, options: readonly (readonly [VideoSettings[K], string])[]): SettingGroup {
  return { key, name, options: options.map(([value, label]) => ({ value, label })) }
}

/** The settings with one changed, from a group's choice. */
export function withSetting(settings: VideoSettings, key: SettingKey, value: string): VideoSettings {
  return { ...settings, [key]: value }
}

/** Fine-tune: what a style decides, one setting at a time. */
export const TUNE_GROUPS: readonly SettingGroup[] = [
  group('feed', 'Kill feed', [['all', 'All kills'], ['mine', 'Only mine'], ['off', 'Off']]),
  group('hud', 'HUD', [['all', 'Everything'], ['min', 'Minimal'], ['off', 'Off']]),
  group('cross', 'Crosshair', [['mine', 'Mine'], ['dot', 'Clean dot'], ['none', 'None']]),
  group('plate', 'Nameplate', [['on', 'On'], ['off', 'Off']]),
  group('music', 'Music', [['kills', 'On the kills'], ['off', 'Off']]),
]

/** What Fine-tune holds, in a line. */
export const TUNE_NAMES = 'Kill feed, HUD, crosshair, nameplate and music'

/** Camera, sound and skins: the third level, after Fine-tune. */
export const ADVANCED_GROUPS: readonly SettingGroup[] = [
  group('view', 'Camera', [['first', 'First person'], ['third', 'Third person']]),
  group('intro', 'Intro', [['fly', 'Fly in'], ['off', 'Off']]),
  group('slow', 'Slow motion', [['last', 'Last kill'], ['every', 'Every kill'], ['off', 'Off']]),
  group('sound', 'Game sound', [['full', 'Full'], ['low', 'Low'], ['off', 'Off']]),
  group('skins', 'Skins', [['played', 'As played'], ['mine', 'My loadout']]),
]

export const LOOKS: readonly { id: LookId; name: string }[] = [
  { id: 'natural', name: 'Natural' },
  { id: 'warm', name: 'Warm' },
  { id: 'cold', name: 'Cold' },
  { id: 'punchy', name: 'Punchy' },
  { id: 'mono', name: 'Mono' },
]

const ADVANCED_DEFAULTS: Pick<VideoSettings, 'view' | 'intro' | 'slow' | 'sound' | 'skins'> = {
  view: 'first',
  intro: 'off',
  slow: 'off',
  sound: 'full',
  skins: 'played',
}

/** A new video: Clean, first person. */
export const DEFAULT_SETTINGS: VideoSettings = {
  ...(STYLES[0] as StyleDefinition).settings,
  ...ADVANCED_DEFAULTS,
}

export function sameSettings(a: VideoSettings, b: VideoSettings): boolean {
  return (Object.keys(DEFAULT_SETTINGS) as SettingKey[]).every((key) => a[key] === b[key])
}

export function sameAdvanced(a: VideoSettings, b: VideoSettings = DEFAULT_SETTINGS): boolean {
  return ADVANCED_GROUPS.every((g) => a[g.key] === b[g.key])
}

const NICE = {
  feed: { all: 'all kills', mine: 'only mine', off: 'off' },
  hud: { all: 'everything', min: 'minimal', off: 'off' },
  cross: { mine: 'yours', dot: 'clean dot', none: 'none' },
  plate: { on: 'on', off: 'off' },
  music: { kills: 'on the kills', off: 'off' },
} as const

/** "Kill feed only mine, HUD minimal, crosshair yours, nameplate on, music on the kills". */
export function tuneSummary(s: VideoSettings): string {
  return `Kill feed ${NICE.feed[s.feed]}, HUD ${NICE.hud[s.hud]}, crosshair ${NICE.cross[s.cross]}, nameplate ${NICE.plate[s.plate]}, music ${NICE.music[s.music]}`
}

/** "First person, game sound full, skins as played". */
export function advancedSummary(s: VideoSettings): string {
  return [
    s.view === 'third' ? 'Third person' : 'First person',
    s.intro === 'fly' ? 'fly-in intro' : '',
    s.slow === 'last' ? 'slow last kill' : s.slow === 'every' ? 'slow every kill' : '',
    s.sound === 'full' ? 'game sound full' : s.sound === 'low' ? 'game sound low' : 'no game sound',
    s.skins === 'mine' ? 'my loadout' : 'skins as played',
  ]
    .filter(Boolean)
    .join(', ')
}

/** What the preview cannot show: "Third person and slow motion show in the finished video." */
export function advancedNote(s: VideoSettings): string {
  const shows = [
    s.view === 'third' ? 'third person' : '',
    s.intro === 'fly' ? 'the intro' : '',
    s.slow !== 'off' ? 'slow motion' : '',
    s.skins === 'mine' ? 'your loadout' : '',
  ].filter(Boolean)
  if (shows.length === 0) return ''
  const text = shows.length === 1 ? (shows[0] as string) : `${shows.slice(0, -1).join(', ')} and ${shows[shows.length - 1] as string}`
  return `${text.charAt(0).toUpperCase()}${text.slice(1)} ${shows.length === 1 ? 'shows' : 'show'} in the finished video`
}

/** How long the video runs with these settings: the intro and slow motion add time. */
export function lengthWith(s: VideoSettings, baseSec: number, kills: number): number {
  const intro = s.intro === 'fly' ? 3 : 0
  const slow = s.slow === 'last' ? 1.5 : s.slow === 'every' ? 1.2 * kills : 0
  return Math.round(baseSec + intro + slow)
}

// ---------------------------------------------------------------- one video

/** Where making a video is. `ready` stays until the settings change. */
export type VideoJob = { state: 'idle' } | { state: 'making'; progress: number } | { state: 'ready' }

/** A kill in the preview's kill feed. */
export interface FeedKill {
  victim: string
  weapon: string
  headshot: boolean
}

export interface StudioVideo {
  ref: VideoRef
  /** "Ace through banana", "Redline", "Your montage". */
  title: string
  /** Under the title: "Inferno 13–7", "Round 17", "AK-47". */
  facts: readonly Fact[]
  picture: Picture
  /** Length with the default settings. */
  baseSec: number
  kills: number
  /** The kills in the preview's feed, the player's first. */
  feed: readonly FeedKill[]
  /** On the nameplate: "Round 17", "AK-47", "5 kills". */
  plate: readonly string[]
  /** The weapon in hand, for the ammo count. */
  weapon: string
  settings: VideoSettings
  /** True when these settings are also the player's default for new videos. */
  everyVideo: boolean
  /** The settings the made video has, once it is made. */
  made?: VideoSettings
  job: VideoJob
  /** Saved to be made when free videos come back. */
  later: boolean
}

/** Making answers `limit` when the player has no free videos left and this would be a new one. */
export type MakeResult = { kind: 'making' } | { kind: 'limit'; nextFree: string }

// ---------------------------------------------------------------- edits

/** One spot on an edit's track and the play that fills it. */
export interface EditSlot {
  /** The kind in a sentence, one and many: "multi-kill", "multi-kills". */
  noun: readonly [string, string]
  playId?: string
  /** Another play of this kind could take the spot. */
  swappable: boolean
}

/** What keeps an edit from being made: "You have 1 noscope. Blind luck needs 3." */
export interface EditShortfall {
  have: number
  need: number
  noun: readonly [string, string]
}

export interface Edit {
  id: string
  name: string
  genre: string
  bpm: number
  lengthSec: number
  picture: Picture
  /** The track's loudness, 0 to 1, for the waveform. */
  wave: readonly number[]
  slots: readonly EditSlot[]
  short?: EditShortfall
}

export function emptySlots(edit: Edit): number {
  return edit.slots.filter((slot) => !slot.playId).length
}

/** "You have 1 noscope. Blind luck needs 3." */
export function shortfallLine(edit: Edit): string | undefined {
  const short = edit.short
  if (!short) return undefined
  const [one, many] = short.noun
  const have = short.have === 0 ? `no ${many}` : `${short.have} ${short.have === 1 ? one : many}`
  return `You have ${have}. ${edit.name} needs ${short.need}.`
}

// ---------------------------------------------------------------- picking

export interface Music {
  id: string
  name: string
}

/** The next montage, while the player is putting it together. */
export interface Mix {
  /** Its plays, in the order they were picked. */
  playIds: readonly string[]
  /** One of `Drafts.music`. */
  music: string
  /** The name the player gives it; empty for the one it gets from its plays. */
  title: string
}

/** What the player has picked for the next montage and for cuts from matches. */
export interface Drafts {
  mix: Mix
  cuts: Readonly<Record<string, { killIds: readonly string[]; music: string }>>
  /** What a video can be cut to. Empty while there is none to offer. */
  music: readonly Music[]
}

/** One kill in a round, where it happened on the map. */
export interface RoundKill {
  /** "r8k2": round 8, the second kill. */
  id: string
  /** Its order in the round, from 1. */
  n: number
  weapon: string
  victim: string
  headshot: boolean
  /** The area's name: "B site". */
  area: string
  /** The area on the map's plan, and the point in it on the 100 x 100 grid. */
  zoneId?: string
  x?: number
  y?: number
}

export interface StudioRound {
  n: number
  won: boolean
  side: 'T' | 'CT'
  /** The play cut from this round, if there is one. */
  playId?: string
  kills: readonly RoundKill[]
}

export interface MatchKills {
  matchId: string
  rounds: readonly StudioRound[]
}

/** About 3 seconds a round and 2.5 a kill. */
export function cutLength(rounds: number, kills: number): number {
  return Math.round(rounds * 3 + kills * 2.5)
}

// ---------------------------------------------------------------- loadout

export interface LoadoutSlot {
  id: string
  /** "AK-47", "CT agent". */
  name: string
  /** The skins it can show; the first is the game's own. */
  options: readonly string[]
}

export interface LoadoutGroup {
  name: string
  slots: readonly LoadoutSlot[]
}

export interface Loadout {
  groups: readonly LoadoutGroup[]
  /** The skin picked for each slot; a slot left out shows the game's own. */
  picks: Readonly<Record<string, string>>
}
