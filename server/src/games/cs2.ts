import type { Buy, SourceId } from '../contract.ts'
import type { KillFacts, PlayFacts } from './facts.ts'
import type { GameRules, PlayWords } from './types.ts'

// CS:GO demos start with HL2DEMO, so they are told apart here.
const DEMO_START = Buffer.from('PBDEMS2\0')

/** Valve's own matches, by mode. */
const VALVE_MODES: Readonly<Record<string, SourceId>> = {
  premier: 'premier',
  competitive: 'competitive',
  scrimcomp2v2: 'wingman',
}

/** Everyone else, by who ran the server. MatchZy, eBot and Pracc are the tools teams play scrims with. */
const SOURCES: Readonly<Record<string, SourceId>> = {
  faceit: 'faceit',
  esea: 'esea',
  esl: 'esl',
  matchzy: 'scrim',
  ebot: 'scrim',
  pracc: 'scrim',
}

/** Maps whose name is not just their id with a capital letter. */
const MAPS: Readonly<Record<string, string>> = { dust2: 'Dust II' }

/** Where players say it another way than the demo parser. */
const WEAPONS: Readonly<Record<string, string>> = {
  M4A1: 'M4A1-S',
  'Desert Eagle': 'Deagle',
  'Zeus x27': 'Zeus',
  'CZ75 Auto': 'CZ75',
  'R8 Revolver': 'R8',
}

/** What a side bought, by the demo parser's word for it. */
const BUYS: Readonly<Record<string, Buy>> = { pistol: 'pistol', eco: 'eco', semi: 'force', 'force-buy': 'force', full: 'full' }

/** The sides when nobody named them: "Team A", "COUNTER-TERRORISTS"; or FACEIT's "team_" and one player's name. */
const UNNAMED = /^(|cts?|ts?|(counter[- ]?)?terrorists?|team[ _]?[ab12]|team_.*)$/i

export const cs2: GameRules = {
  id: 'cs2',
  demoEndings: ['.dem', '.dem.gz', '.dem.bz2', '.dem.zst', '.zip'],
  isDemo: (head) => head.subarray(0, DEMO_START.length).equals(DEMO_START),

  // "de_inferno" is inferno; a workshop map comes with its folder: "workshop/3070284539/de_cache".
  mapId: (name) => {
    const file = name.toLowerCase().split('/').at(-1) ?? ''
    return file.replace(/^(de|cs|ar)_/, '') || 'unknown'
  },

  mapName: (id) => MAPS[id] ?? sentence(id),

  sourceId: (source, mode) => (source === 'valve' ? VALVE_MODES[mode] : SOURCES[source]) ?? 'custom',
  weaponName,
  buy: (word) => BUYS[word],
  isTeamName: (name) => !UNNAMED.test(name.trim()),
  describe,
}

/** "old_town" → "Old town". */
function sentence(id: string): string {
  const words = id.replaceAll('_', ' ').trim()
  return words.slice(0, 1).toUpperCase() + words.slice(1)
}

function weaponName(name: string): string {
  return WEAPONS[name] ?? name
}

function describe(play: PlayFacts): PlayWords {
  const { kills } = play
  const ace = play.labels.includes('ace')
  const clutch = Number(play.labels.find((label) => /^clutch1v\d$/.test(label))?.slice(-1) ?? 0)
  const weapon = mostUsed(kills)
  const mostly = (is: (kill: KillFacts) => boolean) => kills.length > 0 && kills.filter(is).length * 2 > kills.length

  const kinds: string[] = []
  if (ace) kinds.push('ace')
  else if (kills.length >= 4) kinds.push('4k')
  else if (kills.length === 3) kinds.push('3k')
  if (clutch) kinds.push('clutch')
  if (mostly((kill) => kill.weapon === 'AWP')) kinds.push('awp')
  if (mostly((kill) => kill.weaponType === 'pistol')) kinds.push('pistol')
  if (kills.some((kill) => kill.weaponType === 'melee')) kinds.push('knife')

  const tag = ace ? 'Ace' : clutch ? `1v${clutch}` : `${kills.length}K`
  const what = clutch && !ace ? `${tag} clutch` : tag
  return {
    tag,
    title: title(what, kills, weapon),
    weapon,
    kinds,
    // An ace beats everything but a 1v4 or 1v5; between equals, the quicker one wins.
    weight: kills.length * 10 + Math.max(0, clutch - 1) * 12 + (ace ? 20 : 0) - play.durationSec / 100,
  }
}

/** What sets the play apart comes first; an ordinary one is named by its weapon: "Ace with the AK-47". */
function title(what: string, kills: readonly KillFacts[], weapon: string): string {
  if (kills.length >= 3 && kills.every((kill) => kill.headshot)) return `${what}, all headshots`
  if (kills.some((kill) => kill.noScope)) return `${what} with a no-scope`
  if (kills.some((kill) => kill.wallbang)) return `${what} with a wallbang`
  if (kills.some((kill) => kill.throughSmoke)) return `${what} through smoke`
  return weapon ? `${what} with the ${weapon}` : what
}

/** The weapon with the most kills; the first used wins a tie. */
function mostUsed(kills: readonly KillFacts[]): string {
  const counts = new Map<string, number>()
  for (const kill of kills) {
    const name = weaponName(kill.weapon)
    counts.set(name, (counts.get(name) ?? 0) + 1)
  }
  let best = ''
  for (const [name, count] of counts) if (count > (counts.get(best) ?? 0)) best = name
  return best
}
