import type { MatchStats } from '../../domain/types'
import { asset } from '../assets'
import { createRegistry } from '../registry'
import type { GameDefinition, MapDefinition, MapZone, PlayKindDefinition, SourceDefinition, StatDefinition } from './types'

// Map frames are sample stand-ins (official screenshots, see public/sample/SOURCES.md) until the server
// sends a frame from the player's own demo.
const frame = (name: string, focus = '50% 50%') => ({ src: asset(`sample/${name}.webp`), focus })

/** Areas as [name, x, y, w, h] on a 100 x 100 grid, radar orientation; ids come from the names. */
const plan = (areas: readonly (readonly [string, number, number, number, number])[]): MapZone[] =>
  areas.map(([name, x, y, w, h]) => ({ id: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), name, x, y, w, h }))

const maps: MapDefinition[] = [
  {
    id: 'inferno',
    name: 'Inferno',
    pictures: [frame('c04', '62% 50%'), frame('c06', '45% 50%'), frame('c07', '60% 50%'), frame('c05', '60% 50%'), frame('c02', '30% 50%')],
    spots: ['in banana', 'in apartments', 'in mid', 'from the pit', 'on B site', 'through arch'],
    plan: plan([
      ['T spawn', 4, 66, 38, 28],
      ['Banana', 28, 28, 11, 36],
      ['B site', 16, 4, 38, 22],
      ['CT', 56, 4, 36, 16],
      ['Arch', 58, 22, 10, 16],
      ['Mid', 44, 40, 26, 14],
      ['Second mid', 44, 56, 22, 13],
      ['Apartments', 44, 71, 34, 14],
      ['Balcony', 69, 56, 12, 10],
      ['A site', 72, 22, 24, 32],
      ['Pit', 82, 56, 14, 18],
    ]),
  },
  {
    id: 'mirage',
    name: 'Mirage',
    pictures: [frame('c14', '40% 50%'), frame('c17')],
    spots: ['on A site', 'from window', 'from palace', 'in connector', 'in the market'],
    plan: plan([
      ['T spawn', 80, 34, 16, 28],
      ['Mid', 44, 40, 34, 12],
      ['Window', 28, 36, 14, 14],
      ['Connector', 44, 54, 10, 14],
      ['Jungle', 28, 56, 14, 12],
      ['A site', 24, 72, 32, 22],
      ['Ramp', 58, 64, 12, 18],
      ['Palace', 72, 70, 20, 22],
      ['CT', 4, 58, 18, 24],
      ['B site', 4, 4, 26, 24],
      ['Apartments', 32, 6, 46, 14],
      ['Market', 4, 30, 20, 24],
    ]),
  },
  {
    id: 'anubis',
    name: 'Anubis',
    pictures: [frame('c03', '45% 40%'), frame('c08')],
    spots: ['on B site', 'by the canal', 'in mid', 'in A main'],
  },
  {
    id: 'overpass',
    name: 'Overpass',
    pictures: [frame('c09'), frame('c10')],
    spots: ['under monster', 'on long A', 'at the toilets', 'on B site', 'in connector'],
  },
  { id: 'nuke', name: 'Nuke', pictures: [frame('c11', '76% 50%')], spots: ['on ramp', 'outside', 'on A site', 'in secret'] },
  { id: 'ancient', name: 'Ancient', pictures: [frame('c18', '59% 50%')], spots: ['on B ramp', 'in mid', 'in A main', 'at donut'] },
  // Maps players bring demos from that we have no picture of yet. Any other map is named by its id ("Old town").
  ...[
    ['dust2', 'Dust II'],
    ['train', 'Train'],
    ['vertigo', 'Vertigo'],
    ['cache', 'Cache'],
    ['cobblestone', 'Cobblestone'],
    ['tuscan', 'Tuscan'],
    ['italy', 'Italy'],
    ['office', 'Office'],
  ].map(([id = '', name = '']): MapDefinition => ({ id, name, pictures: [], spots: [] })),
]

const playKinds: PlayKindDefinition[] = [
  { id: 'ace', label: 'Ace', plural: 'Aces' },
  { id: '4k', label: '4K', plural: '4K' },
  { id: '3k', label: '3K', plural: '3K' },
  { id: 'clutch', label: 'Clutch', plural: 'Clutches' },
  { id: 'awp', label: 'AWP', plural: 'AWP' },
  { id: 'pistol', label: 'Pistol', plural: 'Pistols' },
  { id: 'knife', label: 'Knife', plural: 'Knife' },
]

const sources: SourceDefinition[] = [
  { id: 'premier', name: 'Premier' },
  { id: 'competitive', name: 'Competitive' },
  { id: 'wingman', name: 'Wingman' },
  { id: 'faceit', name: 'FACEIT' },
  { id: 'esea', name: 'ESEA' },
  { id: 'esl', name: 'ESL' },
  { id: 'scrim', name: 'Scrim' },
  { id: 'custom', name: 'Custom match' },
]

const percent = (part: number, whole: number) => `${Math.round((part / whole) * 100)}%`

const matchStats: StatDefinition[] = [
  { id: 'kd', label: 'K–D', read: (s: MatchStats) => `${s.kills}–${s.deaths}` },
  { id: 'rating', label: 'Rating', read: (s) => s.rating?.toFixed(2) },
  { id: 'adr', label: 'ADR', read: (s) => (s.adr === undefined ? undefined : String(s.adr)) },
  {
    id: 'headshots',
    label: 'Headshots',
    read: (s) => (s.headshotKills === undefined || s.kills === 0 ? undefined : percent(s.headshotKills, s.kills)),
  },
]

export const cs2: GameDefinition = {
  id: 'cs2',
  name: 'Counter-Strike 2',
  shortName: 'CS2',
  demoFiles: {
    extensions: ['.dem', '.dem.gz', '.dem.bz2', '.dem.zst', '.zip'],
    hint: 'Premier, FACEIT, LAN or a scrim',
  },
  roundsPerHalf: 12,
  maps: createRegistry('map', maps),
  playKinds: createRegistry('play kind', playKinds),
  sources: createRegistry('source', sources),
  playRule: 'A play is 3 kills in a round or a won clutch.',
  matchStats,
}
