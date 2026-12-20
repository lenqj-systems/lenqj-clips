import type { MatchStats } from '../../domain/types'
import { asset } from '../assets'
import { createRegistry } from '../registry'
import type { GameDefinition, MapDefinition, PlayKindDefinition, SourceDefinition, StatDefinition } from './types'

// Map frames are sample stand-ins (official screenshots, see public/sample/SOURCES.md) until the server
// sends a frame from the player's own demo.
const frame = (name: string, focus = '50% 50%') => ({ src: asset(`sample/${name}.webp`), focus })

const maps: MapDefinition[] = [
  {
    id: 'inferno',
    name: 'Inferno',
    pictures: [frame('c04', '62% 50%'), frame('c06', '45% 50%'), frame('c07', '60% 50%'), frame('c05', '60% 50%'), frame('c02', '30% 50%')],
    spots: ['in banana', 'in apartments', 'in mid', 'from the pit', 'on B site', 'through arch'],
  },
  {
    id: 'mirage',
    name: 'Mirage',
    pictures: [frame('c14', '40% 50%'), frame('c17')],
    spots: ['on A site', 'from window', 'from palace', 'in connector', 'in the market'],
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
  { id: 'faceit', name: 'FACEIT' },
  { id: 'scrim', name: 'Scrim' },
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
    extensions: ['.dem', '.dem.gz', '.dem.bz2', '.zip'],
    hint: 'Premier, FACEIT, LAN or a scrim',
  },
  roundsPerHalf: 12,
  maps: createRegistry('map', maps),
  playKinds: createRegistry('play kind', playKinds),
  sources: createRegistry('source', sources),
  matchStats,
}
