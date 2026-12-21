import { pic } from '../../seedTypes'
import type { SeedDemoTeam, SeedMatePlay, SeedTeamMatch, SeedTeamMontage } from './seedTypes'

// Generated from the canvas generators (team_data.py, app_team.py): the numbers agree with the boards.
// Every name, title and number is made up.

const mp = (id: string, tag: string, title: string, round: number, weapon: string, secs: number, picture: SeedMatePlay['picture'], kills: number, kinds: readonly string[]): SeedMatePlay =>
  ({ id, tag, title, round, weapon, secs, picture, kills, kinds })

/** The team's name, its mark and who is in it when the sample starts. */
export const SAMPLE_TEAM = {
  id: 'late-round',
  name: 'Late Round',
  tag: 'LTR',
  /** In the order the team page lists them. */
  roster: ['frostbyte', 'zyr0', 'mihu', 'kapa', 'd4n'],
  /** Teammates who had an account before the sample starts; the others have a link waiting. */
  onPlatform: ['zyr0'],
} as const

/** The other four players of every demo: their plays, and which of the player's own plays go into the team montage. */
export const SAMPLE_TEAM_DEMOS: Readonly<Record<string, SeedDemoTeam>> = {
  vtg: {
    mine: ['p6', 'p3', 'p4'],
    cover: pic('c02', '55% 50%'),
    mates: [
      {
        name: 'zyr0',
        plays: [
          mp('z1', '1v2', '1v2 on B site', 9, 'M4A1-S', 19, pic('c07', '45% 50%', 1.3), 2, ['clutch']),
          mp('z2', 'AWP', 'AWP double in mid', 16, 'AWP', 9, pic('c02', '48% 50%', 1.2), 2, ['awp']),
        ],
      },
      {
        name: 'mihu',
        plays: [
          mp('h1', '3K', '3K in banana', 2, 'AK-47', 13, pic('c04', '28% 50%'), 3, ['3k']),
          mp('h2', '3K', '3K in apartments', 5, 'AK-47', 14, pic('c05', '35% 50%'), 3, ['3k']),
          mp('h3', 'Deagle', 'Deagle double on A', 13, 'Desert Eagle', 8, pic('c06', '75% 50%'), 2, ['pistol']),
        ],
      },
      {
        name: 'kapa',
        plays: [
          mp('k1', '3K', '3K from the pit', 19, 'AWP', 15, pic('c07', '88% 50%'), 3, ['3k', 'awp']),
        ],
      },
      { name: 'd4n', plays: [] },
    ],
  },
  mrg: {
    mine: ['m3', 'm2', 'm1'],
    cover: pic('c17', '50% 50%'),
    mates: [
      {
        name: 'zyr0',
        plays: [
          mp('mrg-zyr00', '3K', '3K on A site', 18, 'AK-47', 15, pic('c14', '68% 50%'), 3, ['3k']),
        ],
      },
      {
        name: 'mihu',
        plays: [
          mp('mrg-mihu0', '1v2', '1v2 from window', 13, 'AK-47', 21, pic('c17', '11% 50%'), 2, ['clutch']),
          mp('mrg-mihu1', 'AWP', 'AWP double from palace', 17, 'AWP', 9, pic('c14', '24% 50%'), 2, ['awp']),
        ],
      },
      {
        name: 'kapa',
        plays: [
          mp('mrg-kapa0', '3K', '3K in connector', 10, 'AK-47', 16, pic('c17', '57% 50%'), 3, ['3k']),
        ],
      },
      {
        name: 'd4n',
        plays: [
          mp('mrg-d4n1', '3K', '3K from window', 8, 'M4A1-S', 12, pic('c17', '13% 50%'), 3, ['3k']),
          mp('mrg-d4n0', '1v2', '1v2 in the market', 12, 'AK-47', 18, pic('c14', '70% 50%'), 2, ['clutch']),
        ],
      },
    ],
  },
  anb: {
    mine: ['a1', 'a2'],
    cover: pic('c08', '50% 50%'),
    mates: [
      {
        name: 'zyr0',
        plays: [
          mp('y1', '3K', '3K in mid', 4, 'AK-47', 14, pic('c08', '40% 50%'), 3, ['3k']),
          mp('y2', '1v2', '1v2 in A main', 20, 'M4A1-S', 18, pic('c08', '75% 50%', 1.3), 2, ['clutch']),
        ],
      },
      {
        name: 'mihu',
        plays: [
          mp('w1', 'Deagle', 'Deagle double on B', 8, 'Desert Eagle', 8, pic('c03', '20% 50%'), 2, ['pistol']),
        ],
      },
      { name: 'kapa', plays: [] },
      {
        name: 'd4n',
        plays: [
          mp('q1', 'AWP', 'AWP double by the canal', 11, 'AWP', 9, pic('c03', '55% 50%', 1.25), 2, ['awp']),
        ],
      },
    ],
  },
  inf1: {
    mine: ['o1'],
    cover: pic('c10', '11% 50%'),
    mates: [
      {
        name: 'zyr0',
        plays: [
          mp('inf1-zyr00', '1v2', '1v2 under monster', 17, 'M4A1-S', 18, pic('c09', '78% 50%'), 2, ['clutch']),
        ],
      },
      {
        name: 'mihu',
        plays: [
          mp('inf1-mihu0', '3K', '3K on long A', 5, 'AK-47', 12, pic('c10', '11% 50%'), 3, ['3k']),
          mp('inf1-mihu1', 'Deagle', 'Deagle double at the toilets', 11, 'Desert Eagle', 9, pic('c09', '34% 50%'), 2, ['pistol']),
        ],
      },
      {
        name: 'kapa',
        plays: [
          mp('inf1-kapa0', '1v2', '1v2 on B site', 2, 'M4A1-S', 19, pic('c10', '57% 50%'), 2, ['clutch']),
        ],
      },
      {
        name: 'd4n',
        plays: [
          mp('inf1-d4n0', '1v2', '1v2 in connector', 24, 'M4A1-S', 19, pic('c09', '80% 50%'), 2, ['clutch']),
        ],
      },
    ],
  },
  vtg2: {
    mine: ['vtg2-3', 'vtg2-0', 'vtg2-2'],
    cover: pic('c04', '90% 50%'),
    mates: [
      {
        name: 'zyr0',
        plays: [
          mp('vtg2-zyr00', '4K', 'Four in banana', 11, 'M4A4', 18, pic('c04', '90% 50%'), 4, ['4k']),
        ],
      },
      { name: 'mihu', plays: [] },
      {
        name: 'kapa',
        plays: [
          mp('vtg2-kapa0', 'AWP', 'AWP double in apartments', 8, 'AWP', 10, pic('c06', '6% 50%'), 2, ['awp']),
        ],
      },
      { name: 'd4n', plays: [] },
    ],
  },
  nuk: {
    mine: [],
    cover: pic('c11', '37% 50%'),
    mates: [
      { name: 'zyr0', plays: [] },
      {
        name: 'mihu',
        plays: [
          mp('nuk-mihu0', '3K', '3K on ramp', 4, 'M4A1-S', 13, pic('c11', '14% 50%'), 3, ['3k']),
        ],
      },
      { name: 'kapa', plays: [] },
      {
        name: 'd4n',
        plays: [
          mp('nuk-d4n0', '4K', 'Four outside', 11, 'M4A4', 17, pic('c11', '37% 50%'), 4, ['4k']),
        ],
      },
    ],
  },
  mrg2: {
    mine: ['mrg2-0', 'mrg2-1', 'mrg2-2'],
    cover: pic('c14', '40% 50%'),
    mates: [
      {
        name: 'zyr0',
        plays: [
          mp('mrg2-zyr00', '3K', '3K on A site', 23, 'AK-47', 12, pic('c14', '68% 50%'), 3, ['3k']),
        ],
      },
      { name: 'mihu', plays: [] },
      {
        name: 'kapa',
        plays: [
          mp('mrg2-kapa0', '1v2', '1v2 from window', 4, 'M4A1-S', 16, pic('c17', '11% 50%'), 2, ['clutch']),
        ],
      },
      {
        name: 'd4n',
        plays: [
          mp('mrg2-d4n1', '3K', '3K in connector', 6, 'M4A1-S', 14, pic('c17', '57% 50%'), 3, ['3k']),
          mp('mrg2-d4n0', 'AWP', 'AWP double from palace', 21, 'AWP', 10, pic('c14', '24% 50%'), 2, ['awp']),
        ],
      },
    ],
  },
  anc: {
    mine: ['anc-0', 'anc-1'],
    cover: pic('c18', '87% 50%'),
    mates: [
      { name: 'zyr0', plays: [] },
      {
        name: 'mihu',
        plays: [
          mp('anc-mihu0', '4K', 'Four on B ramp', 20, 'M4A4', 20, pic('c18', '87% 50%'), 4, ['4k']),
        ],
      },
      {
        name: 'kapa',
        plays: [
          mp('anc-kapa0', 'Deagle', 'Deagle double in mid', 18, 'Desert Eagle', 7, pic('c18', '20% 50%'), 2, ['pistol']),
        ],
      },
      {
        name: 'd4n',
        plays: [
          mp('anc-d4n0', '1v2', '1v2 in A main', 4, 'AK-47', 21, pic('c18', '43% 50%'), 2, ['clutch']),
          mp('anc-d4n1', 'AWP', 'AWP double at donut', 10, 'AWP', 9, pic('c18', '66% 50%'), 2, ['awp']),
        ],
      },
    ],
  },
  vtg3: {
    mine: ['vtg3-0', 'vtg3-1'],
    cover: pic('c04', '90% 50%'),
    mates: [
      {
        name: 'zyr0',
        plays: [
          mp('vtg3-zyr00', '4K', 'Four in banana', 4, 'M4A4', 16, pic('c04', '90% 50%'), 4, ['4k']),
        ],
      },
      {
        name: 'mihu',
        plays: [
          mp('vtg3-mihu0', '3K', '3K in apartments', 2, 'AK-47', 16, pic('c06', '6% 50%'), 3, ['3k']),
        ],
      },
      {
        name: 'kapa',
        plays: [
          mp('vtg3-kapa1', 'Deagle', 'Deagle double from the pit', 8, 'Desert Eagle', 9, pic('c05', '67% 50%'), 2, ['pistol']),
          mp('vtg3-kapa0', '1v2', '1v2 in mid', 18, 'AK-47', 16, pic('c07', '44% 50%'), 2, ['clutch']),
        ],
      },
      {
        name: 'd4n',
        plays: [
          mp('vtg3-d4n0', 'AWP', 'AWP double on B site', 19, 'AWP', 8, pic('c02', '60% 50%'), 2, ['awp']),
        ],
      },
    ],
  },
  anb2: {
    mine: ['anb2-0'],
    cover: pic('c08', '11% 50%'),
    mates: [
      {
        name: 'zyr0',
        plays: [
          mp('anb2-zyr01', '4K', 'Four by the canal', 2, 'AK-47', 17, pic('c08', '11% 50%'), 4, ['4k']),
          mp('anb2-zyr00', 'AWP', 'AWP double on B site', 16, 'AWP', 10, pic('c03', '73% 50%'), 2, ['awp']),
        ],
      },
      {
        name: 'mihu',
        plays: [
          mp('anb2-mihu0', '4K', 'Four in mid', 12, 'M4A4', 17, pic('c03', '29% 50%'), 4, ['4k']),
        ],
      },
      { name: 'kapa', plays: [] },
      { name: 'd4n', plays: [] },
    ],
  },
  mrg3: {
    mine: ['mrg3-0', 'mrg3-1'],
    cover: pic('c14', '40% 50%'),
    mates: [
      { name: 'zyr0', plays: [] },
      {
        name: 'mihu',
        plays: [
          mp('mrg3-mihu0', '1v2', '1v2 on A site', 10, 'AK-47', 17, pic('c14', '68% 50%'), 2, ['clutch']),
        ],
      },
      {
        name: 'kapa',
        plays: [
          mp('mrg3-kapa0', '1v2', '1v2 from window', 14, 'AK-47', 15, pic('c17', '11% 50%'), 2, ['clutch']),
        ],
      },
      { name: 'd4n', plays: [] },
    ],
  },
  inf2: {
    mine: ['inf2-1', 'inf2-2', 'inf2-0'],
    cover: pic('c09', '34% 50%'),
    mates: [
      {
        name: 'zyr0',
        plays: [
          mp('inf2-zyr00', 'AWP', 'AWP double under monster', 19, 'AWP', 10, pic('c09', '78% 50%'), 2, ['awp']),
        ],
      },
      {
        name: 'mihu',
        plays: [
          mp('inf2-mihu0', '3K', '3K on long A', 2, 'AK-47', 13, pic('c10', '11% 50%'), 3, ['3k']),
        ],
      },
      { name: 'kapa', plays: [] },
      {
        name: 'd4n',
        plays: [
          mp('inf2-d4n0', '4K', 'Four at the toilets', 3, 'M4A4', 17, pic('c09', '34% 50%'), 4, ['4k']),
        ],
      },
    ],
  },
  vtg4: {
    mine: ['vtg4-0', 'vtg4-1'],
    cover: pic('c04', '90% 50%'),
    mates: [
      { name: 'zyr0', plays: [] },
      {
        name: 'mihu',
        plays: [
          mp('vtg4-mihu0', '4K', 'Four in banana', 9, 'AK-47', 18, pic('c04', '90% 50%'), 4, ['4k']),
        ],
      },
      {
        name: 'kapa',
        plays: [
          mp('vtg4-kapa1', 'Deagle', 'Deagle double in mid', 18, 'Desert Eagle', 9, pic('c07', '44% 50%'), 2, ['pistol']),
          mp('vtg4-kapa0', '3K', '3K in apartments', 22, 'AK-47', 15, pic('c06', '6% 50%'), 3, ['3k']),
        ],
      },
      {
        name: 'd4n',
        plays: [
          mp('vtg4-d4n0', '3K', '3K from the pit', 1, 'M4A1-S', 13, pic('c05', '67% 50%'), 3, ['3k']),
        ],
      },
    ],
  },
  anb3: {
    mine: ['anb3-0', 'anb3-1'],
    cover: pic('c03', '45% 40%'),
    mates: [
      {
        name: 'zyr0',
        plays: [
          mp('anb3-zyr00', 'AWP', 'AWP double on B site', 2, 'AWP', 10, pic('c03', '73% 50%'), 2, ['awp']),
        ],
      },
      { name: 'mihu', plays: [] },
      {
        name: 'kapa',
        plays: [
          mp('anb3-kapa0', 'AWP', 'AWP double by the canal', 22, 'AWP', 10, pic('c08', '11% 50%'), 2, ['awp']),
        ],
      },
      {
        name: 'd4n',
        plays: [
          mp('anb3-d4n0', 'AWP', 'AWP double in mid', 5, 'AWP', 10, pic('c03', '29% 50%'), 2, ['awp']),
          mp('anb3-d4n1', 'Deagle', 'Deagle double in A main', 17, 'Desert Eagle', 7, pic('c08', '57% 50%'), 2, ['pistol']),
        ],
      },
    ],
  },
  mrg4: {
    mine: [],
    cover: pic('c17', '11% 50%'),
    mates: [
      {
        name: 'zyr0',
        plays: [
          mp('mrg4-zyr00', 'AWP', 'AWP double on A site', 11, 'AWP', 9, pic('c14', '68% 50%'), 2, ['awp']),
        ],
      },
      {
        name: 'mihu',
        plays: [
          mp('mrg4-mihu0', '1v2', '1v2 from window', 6, 'M4A1-S', 20, pic('c17', '11% 50%'), 2, ['clutch']),
        ],
      },
      {
        name: 'kapa',
        plays: [
          mp('mrg4-kapa0', 'AWP', 'AWP double from palace', 19, 'AWP', 10, pic('c14', '24% 50%'), 2, ['awp']),
        ],
      },
      { name: 'd4n', plays: [] },
    ],
  },
  anc2: {
    mine: ['anc2-2', 'anc2-1', 'anc2-0'],
    cover: pic('c18', '89% 50%'),
    mates: [
      {
        name: 'zyr0',
        plays: [
          mp('anc2-zyr00', 'Deagle', 'Deagle double on B ramp', 22, 'Desert Eagle', 7, pic('c18', '87% 50%'), 2, ['pistol']),
        ],
      },
      {
        name: 'mihu',
        plays: [
          mp('anc2-mihu0', '1v2', '1v2 in mid', 19, 'M4A1-S', 21, pic('c18', '20% 50%'), 2, ['clutch']),
          mp('anc2-mihu1', 'Deagle', 'Deagle double in A main', 25, 'Desert Eagle', 9, pic('c18', '43% 50%'), 2, ['pistol']),
        ],
      },
      {
        name: 'kapa',
        plays: [
          mp('anc2-kapa0', 'Deagle', 'Deagle double at donut', 9, 'Desert Eagle', 7, pic('c18', '66% 50%'), 2, ['pistol']),
        ],
      },
      {
        name: 'd4n',
        plays: [
          mp('anc2-d4n0', '4K', 'Four on B ramp', 13, 'AK-47', 16, pic('c18', '89% 50%'), 4, ['4k']),
        ],
      },
    ],
  },
  vtg5: {
    mine: ['vtg5-1', 'vtg5-0'],
    cover: pic('c04', '90% 50%'),
    mates: [
      { name: 'zyr0', plays: [] },
      {
        name: 'mihu',
        plays: [
          mp('vtg5-mihu0', '4K', 'Four in banana', 2, 'M4A4', 18, pic('c04', '90% 50%'), 4, ['4k']),
          mp('vtg5-mihu1', 'AWP', 'AWP double in apartments', 19, 'AWP', 10, pic('c06', '6% 50%'), 2, ['awp']),
        ],
      },
      {
        name: 'kapa',
        plays: [
          mp('vtg5-kapa0', 'Deagle', 'Deagle double in mid', 18, 'Desert Eagle', 8, pic('c07', '44% 50%'), 2, ['pistol']),
        ],
      },
      {
        name: 'd4n',
        plays: [
          mp('vtg5-d4n0', 'AWP', 'AWP double from the pit', 1, 'AWP', 10, pic('c05', '67% 50%'), 2, ['awp']),
        ],
      },
    ],
  },
  inf3: {
    mine: ['inf3-0'],
    cover: pic('c10', '57% 50%'),
    mates: [
      {
        name: 'zyr0',
        plays: [
          mp('inf3-zyr00', 'Deagle', 'Deagle double under monster', 19, 'Desert Eagle', 7, pic('c09', '78% 50%'), 2, ['pistol']),
        ],
      },
      {
        name: 'mihu',
        plays: [
          mp('inf3-mihu0', '3K', '3K on long A', 16, 'M4A1-S', 13, pic('c10', '11% 50%'), 3, ['3k']),
        ],
      },
      {
        name: 'kapa',
        plays: [
          mp('inf3-kapa0', '1v2', '1v2 at the toilets', 23, 'M4A1-S', 19, pic('c09', '34% 50%'), 2, ['clutch']),
        ],
      },
      {
        name: 'd4n',
        plays: [
          mp('inf3-d4n1', 'Deagle', 'Deagle double in connector', 3, 'Desert Eagle', 7, pic('c09', '80% 50%'), 2, ['pistol']),
          mp('inf3-d4n0', '4K', 'Four on B site', 15, 'M4A4', 19, pic('c10', '57% 50%'), 4, ['4k']),
        ],
      },
    ],
  },
  anb4: {
    mine: ['anb4-0'],
    cover: pic('c03', '45% 40%'),
    mates: [
      { name: 'zyr0', plays: [] },
      {
        name: 'mihu',
        plays: [
          mp('anb4-mihu0', 'AWP', 'AWP double on B site', 23, 'AWP', 10, pic('c03', '73% 50%'), 2, ['awp']),
        ],
      },
      { name: 'kapa', plays: [] },
      { name: 'd4n', plays: [] },
    ],
  },
  vtg6: {
    mine: ['vtg6-0'],
    cover: pic('c07', '44% 50%'),
    mates: [
      {
        name: 'zyr0',
        plays: [
          mp('vtg6-zyr00', '3K', '3K in banana', 14, 'AK-47', 15, pic('c04', '90% 50%'), 3, ['3k']),
        ],
      },
      {
        name: 'mihu',
        plays: [
          mp('vtg6-mihu1', '3K', '3K in mid', 3, 'AK-47', 16, pic('c07', '44% 50%'), 3, ['3k']),
          mp('vtg6-mihu0', '3K', '3K in apartments', 8, 'AK-47', 13, pic('c06', '6% 50%'), 3, ['3k']),
        ],
      },
      { name: 'kapa', plays: [] },
      {
        name: 'd4n',
        plays: [
          mp('vtg6-d4n0', 'Deagle', 'Deagle double from the pit', 4, 'Desert Eagle', 9, pic('c05', '67% 50%'), 2, ['pistol']),
        ],
      },
    ],
  },
  mrg5: {
    mine: [],
    cover: pic('c17', '57% 50%'),
    mates: [
      {
        name: 'zyr0',
        plays: [
          mp('mrg5-zyr00', 'AWP', 'AWP double on A site', 1, 'AWP', 9, pic('c14', '68% 50%'), 2, ['awp']),
        ],
      },
      {
        name: 'mihu',
        plays: [
          mp('mrg5-mihu0', '4K', 'Four from window', 14, 'AK-47', 20, pic('c17', '11% 50%'), 4, ['4k']),
        ],
      },
      {
        name: 'kapa',
        plays: [
          mp('mrg5-kapa1', '4K', 'Four in connector', 2, 'AK-47', 18, pic('c17', '57% 50%'), 4, ['4k']),
          mp('mrg5-kapa0', 'Deagle', 'Deagle double from palace', 12, 'Desert Eagle', 9, pic('c14', '24% 50%'), 2, ['pistol']),
        ],
      },
      { name: 'd4n', plays: [] },
    ],
  },
}

/** The team's matches in the last 30 days, newest first. */
export const SAMPLE_TEAM_MATCHES: readonly SeedTeamMatch[] = [
  {
    id: 'vtg',
    rounds: 'WTp0WTb1LTb0WTb1WTb0LTf0LTf0WTb0WTb0LTe0WTb1LTb0WCp1WCb1LCb0WCb1WCb1LCb1WCb0WCb1',
    lines: {
      frostbyte: [27, 14, 4, 104, 85, 56, 1.52, 6, 2, 1, 2, 1],
      zyr0: [19, 13, 6, 82, 80, 47, 1.21, 2, 0, 0, 0, 1],
      mihu: [15, 14, 7, 71, 75, 40, 1.02, 1, 4, 0, 0, 2],
      kapa: [12, 15, 5, 63, 70, 33, 0.88, 0, 3, 0, 0, 3],
      d4n: [10, 15, 8, 58, 65, 30, 0.79, 0, 2, 0, 0, 6],
    },
    them: [
      ['vortex', 22, 16, 3, 92, 50, 70, 1.18],
      ['nyx', 16, 17, 5, 74, 44, 65, 0.97],
      ['b0b', 13, 16, 4, 62, 38, 60, 0.84],
      ['sarm4', 11, 17, 6, 55, 36, 55, 0.74],
      ['tek', 9, 17, 4, 49, 33, 50, 0.62],
    ],
    plays: [['frostbyte', 'p1', 1], ['mihu', 'h1', 2], ['frostbyte', 'p2', 4], ['mihu', 'h2', 5], ['frostbyte', 'p3', 8], ['zyr0', 'z1', 9], ['frostbyte', 'p4', 11], ['mihu', 'h3', 13], ['frostbyte', 'p5', 14], ['zyr0', 'z2', 16], ['frostbyte', 'p6', 17], ['kapa', 'k1', 19], ['frostbyte', 'p7', 20]],
  },
  {
    id: 'mrg',
    rounds: 'WTp1LTb0WTb1LTb0LTb0LTb0WTf1WTb0WTb1WTb0LTe0LTb0WCp1LCb0LCb0WCb1LCb0WCb1WCb0LCe1WCb0LCf1WCb0WCb0',
    lines: {
      frostbyte: [24, 17, 6, 88, 79, 50, 1.21, 4, 3, 1, 3, 2],
      kapa: [19, 16, 6, 102, 69, 37, 1.1, 1, 5, 0, 0, 2],
      d4n: [18, 17, 5, 102, 67, 36, 1.03, 0, 4, 1, 1, 3],
      zyr0: [17, 19, 6, 85, 71, 52, 0.94, 4, 2, 0, 0, 2],
      mihu: [17, 17, 2, 95, 61, 31, 0.95, 0, 1, 0, 1, 4],
    },
    them: [
      ['r1ver', 20, 22, 5, 103, 39, 68, 1.04],
      ['rook', 18, 14, 8, 92, 45, 75, 1.09],
      ['hexa', 16, 19, 3, 83, 45, 58, 0.87],
      ['sn0w', 16, 24, 8, 79, 41, 71, 0.85],
      ['blitz', 16, 16, 2, 86, 30, 64, 0.91],
    ],
    plays: [['frostbyte', 'm1', 3], ['d4n', 'mrg-d4n1', 8], ['frostbyte', 'm2', 9], ['kapa', 'mrg-kapa0', 10], ['d4n', 'mrg-d4n0', 12], ['mihu', 'mrg-mihu0', 13], ['mihu', 'mrg-mihu1', 17], ['zyr0', 'mrg-zyr00', 18], ['frostbyte', 'm3', 21]],
  },
  {
    id: 'anb',
    rounds: 'LTp0LTe1LTb1WTb1LTb0WTb0LTb0WTf1WTb1WTf1WTb1WTb1WCp1WCb1WCb1WCb0LCb0WCb1LCb0LCb0LCb0WCb1',
    lines: {
      frostbyte: [21, 15, 5, 86, 77, 48, 1.19, 4, 2, 0, 2, 1],
      d4n: [16, 13, 6, 90, 59, 33, 1.04, 3, 0, 0, 0, 3],
      kapa: [14, 13, 5, 87, 68, 52, 0.94, 0, 1, 0, 0, 5],
      mihu: [12, 11, 5, 74, 63, 35, 0.86, 3, 4, 0, 0, 4],
      zyr0: [9, 15, 5, 47, 64, 31, 0.62, 3, 2, 0, 0, 0],
    },
    them: [
      ['vexx', 15, 17, 2, 90, 41, 56, 0.89],
      ['lyn', 14, 11, 8, 85, 53, 66, 0.99],
      ['ash3', 14, 15, 6, 86, 50, 80, 0.91],
      ['sn0w', 12, 16, 4, 76, 56, 79, 0.77],
      ['m0ss', 12, 13, 7, 76, 54, 64, 0.85],
    ],
    plays: [['zyr0', 'y1', 4], ['frostbyte', 'a2', 6], ['mihu', 'w1', 8], ['d4n', 'q1', 11], ['frostbyte', 'a1', 15], ['zyr0', 'y2', 20]],
  },
  {
    id: 'inf1',
    rounds: 'LTp0WTf1LTf1LTb0WTb1WTb0LTb1WTb1LTb0LTb0WTb1LTb1LCp0WCf0LCb0LCf1WCb1LCb0WCb0WCb1LCe0WCb1WCb1LCe0',
    lines: {
      d4n: [18, 14, 8, 90, 79, 30, 1.08, 1, 2, 1, 1, 5],
      frostbyte: [17, 19, 7, 74, 71, 47, 0.94, 3, 3, 0, 2, 3],
      kapa: [12, 16, 4, 69, 72, 41, 0.74, 3, 2, 0, 1, 3],
      zyr0: [11, 14, 5, 62, 59, 44, 0.72, 4, 2, 0, 0, 0],
      mihu: [11, 14, 8, 65, 64, 45, 0.76, 1, 3, 0, 0, 4],
    },
    them: [
      ['oryx', 20, 13, 5, 105, 56, 79, 1.17],
      ['tarn', 17, 16, 8, 97, 45, 71, 1.03],
      ['rook', 15, 15, 6, 86, 31, 67, 0.92],
      ['n0va', 13, 12, 3, 64, 34, 61, 0.81],
      ['sn0w', 12, 13, 4, 64, 49, 74, 0.77],
    ],
    plays: [['kapa', 'inf1-kapa0', 2], ['mihu', 'inf1-mihu0', 5], ['mihu', 'inf1-mihu1', 11], ['zyr0', 'inf1-zyr00', 17], ['frostbyte', 'o1', 19], ['d4n', 'inf1-d4n0', 24]],
  },
  {
    id: 'vtg2',
    rounds: 'LCp0WCf0WCb0LCf0WCb1WCb0WCb1WCb1WCb1WCb1WCb1WCb1WTp1LTb1WTb1LTe1WTb0',
    lines: {
      frostbyte: [22, 9, 3, 98, 88, 59, 1.61, 5, 2, 1, 1, 2],
      d4n: [12, 12, 8, 87, 62, 45, 0.99, 0, 2, 0, 1, 2],
      zyr0: [9, 10, 2, 62, 65, 45, 0.76, 3, 0, 1, 2, 2],
      mihu: [8, 13, 6, 54, 75, 42, 0.67, 2, 1, 1, 2, 4],
      kapa: [8, 10, 5, 63, 68, 34, 0.74, 1, 1, 0, 1, 3],
    },
    them: [
      ['d1sc', 12, 13, 5, 87, 29, 78, 0.94],
      ['ash3', 11, 11, 8, 85, 34, 68, 0.95],
      ['kvlt', 11, 11, 4, 89, 41, 61, 0.92],
      ['n0va', 10, 15, 7, 70, 29, 66, 0.78],
      ['echo', 10, 9, 4, 77, 49, 56, 0.88],
    ],
    plays: [['frostbyte', 'vtg2-0', 3], ['frostbyte', 'vtg2-1', 6], ['frostbyte', 'vtg2-2', 7], ['kapa', 'vtg2-kapa0', 8], ['zyr0', 'vtg2-zyr00', 11], ['frostbyte', 'vtg2-3', 17]],
  },
  {
    id: 'nuk',
    opponent: { name: 'Grey Harbor', tag: 'GRH' },
    rounds: 'WCp1LCb0WCb0WCb1WCb1LCb0LCe0LCb0LCb0WCb1LCb1LCf1LTp1LTe0WTb1WTb0LTe0LTb1LTe0LTe1WTb1',
    lines: {
      mihu: [16, 12, 4, 99, 59, 42, 1.07, 2, 3, 0, 1, 2],
      frostbyte: [14, 18, 4, 66, 62, 43, 0.78, 2, 4, 0, 3, 1],
      d4n: [12, 16, 3, 70, 62, 29, 0.77, 1, 1, 0, 0, 6],
      kapa: [10, 16, 6, 57, 69, 43, 0.68, 5, 1, 1, 2, 2],
      zyr0: [9, 12, 5, 61, 62, 46, 0.7, 1, 1, 1, 2, 2],
    },
    them: [
      ['kvlt', 21, 11, 3, 122, 35, 58, 1.35],
      ['mav', 18, 10, 7, 108, 48, 63, 1.24],
      ['oryx', 13, 15, 2, 82, 38, 65, 0.84],
      ['vexx', 13, 14, 4, 79, 35, 76, 0.87],
      ['brkn', 9, 11, 4, 49, 43, 56, 0.68],
    ],
    plays: [['mihu', 'nuk-mihu0', 4], ['d4n', 'nuk-d4n0', 11]],
  },
  {
    id: 'mrg2',
    rounds: 'LCp0LCf0WCf1LCb1WCb1LCf0LCf1LCf0LCb1LCf0WCb1WCb1WTp0WTb1LTb0WTb1WTb1WTb0LTb0WTb1WTb0WTb0WTb1',
    lines: {
      frostbyte: [23, 16, 5, 85, 78, 52, 1.17, 4, 3, 1, 2, 1],
      zyr0: [18, 17, 8, 106, 80, 34, 1.09, 2, 3, 0, 0, 1],
      d4n: [15, 14, 4, 83, 73, 45, 0.93, 0, 1, 0, 0, 3],
      kapa: [11, 13, 4, 65, 80, 31, 0.74, 1, 1, 0, 0, 3],
      mihu: [10, 16, 3, 53, 72, 51, 0.63, 5, 3, 0, 0, 3],
    },
    them: [
      ['d1sc', 18, 18, 2, 99, 41, 59, 1],
      ['pyro', 17, 13, 7, 89, 43, 67, 1.07],
      ['lyn', 15, 12, 3, 81, 46, 59, 0.94],
      ['brkn', 14, 14, 7, 76, 53, 76, 0.9],
      ['hexa', 12, 20, 8, 65, 48, 68, 0.73],
    ],
    plays: [['frostbyte', 'mrg2-0', 3], ['kapa', 'mrg2-kapa0', 4], ['frostbyte', 'mrg2-1', 5], ['d4n', 'mrg2-d4n1', 6], ['frostbyte', 'mrg2-2', 16], ['d4n', 'mrg2-d4n0', 21], ['zyr0', 'mrg2-zyr00', 23]],
  },
  {
    id: 'anc',
    opponent: { name: 'Ninth Gear', tag: 'NTG' },
    rounds: 'LCp0LCf0LCf0LCb0LCb0LCe0WCb1LCb0WCb1LCb0WCb1WCb1WTp0WTb1LTb0LTe0WTb0WTb1WTb1LTb0WTb1LTb0LTb0',
    lines: {
      frostbyte: [18, 18, 6, 79, 70, 50, 0.99, 3, 3, 1, 3, 1],
      kapa: [17, 11, 3, 96, 76, 51, 1.07, 2, 4, 0, 0, 4],
      zyr0: [16, 16, 2, 89, 62, 45, 0.93, 0, 1, 0, 1, 2],
      mihu: [15, 15, 7, 84, 59, 40, 0.95, 2, 4, 0, 2, 4],
      d4n: [13, 18, 7, 74, 60, 36, 0.8, 1, 3, 0, 0, 3],
    },
    them: [
      ['m0ss', 21, 13, 8, 117, 55, 78, 1.29],
      ['hexa', 17, 17, 6, 100, 32, 61, 1.02],
      ['mav', 15, 14, 3, 87, 40, 69, 0.93],
      ['echo', 14, 19, 3, 73, 32, 71, 0.79],
      ['r1ver', 11, 16, 2, 59, 54, 56, 0.67],
    ],
    plays: [['d4n', 'anc-d4n0', 4], ['d4n', 'anc-d4n1', 10], ['frostbyte', 'anc-0', 17], ['kapa', 'anc-kapa0', 18], ['frostbyte', 'anc-1', 19], ['mihu', 'anc-mihu0', 20]],
  },
  {
    id: 'vtg3',
    opponent: { name: 'Ember Row', tag: 'EMB' },
    rounds: 'WTp0LTb0LTb1WTb1WTb0LTe0WTb0WTf1WTe1WTf0WTb1LTf0WCp1LCb0LCb0WCb1LCe0WCb1WCb1WCf1LCb1',
    lines: {
      frostbyte: [20, 14, 7, 83, 80, 55, 1.14, 4, 2, 1, 2, 1],
      d4n: [17, 13, 7, 98, 61, 30, 1.13, 1, 2, 0, 0, 5],
      mihu: [14, 16, 4, 86, 61, 54, 0.9, 1, 5, 0, 1, 4],
      kapa: [9, 10, 2, 53, 71, 31, 0.69, 1, 1, 0, 1, 3],
      zyr0: [8, 15, 4, 51, 59, 33, 0.58, 4, 0, 1, 2, 2],
    },
    them: [
      ['lyn', 20, 15, 2, 125, 43, 66, 1.23],
      ['mav', 16, 18, 4, 93, 52, 60, 0.97],
      ['tarn', 14, 11, 7, 79, 32, 61, 0.99],
      ['d1sc', 10, 12, 8, 61, 48, 58, 0.77],
      ['hexa', 8, 12, 2, 44, 37, 67, 0.59],
    ],
    plays: [['frostbyte', 'vtg3-0', 1], ['mihu', 'vtg3-mihu0', 2], ['zyr0', 'vtg3-zyr00', 4], ['frostbyte', 'vtg3-1', 5], ['kapa', 'vtg3-kapa1', 8], ['kapa', 'vtg3-kapa0', 18], ['d4n', 'vtg3-d4n0', 19]],
  },
  {
    id: 'anb2',
    rounds: 'LTp0LTe1WTb1LTe0WTb1LTe0LTe0WTf1WTf1WTb0WTb1LTb1LCp0LCe0LCe0WCb1LCb0LCb0LCb0LCb0WCb1WCb0',
    lines: {
      kapa: [18, 11, 2, 101, 72, 40, 1.13, 1, 4, 1, 1, 5],
      d4n: [18, 13, 5, 101, 71, 51, 1.13, 1, 1, 0, 0, 6],
      zyr0: [16, 13, 8, 89, 63, 56, 1.06, 3, 3, 0, 0, 1],
      frostbyte: [15, 18, 4, 70, 66, 47, 0.86, 2, 3, 0, 2, 1],
      mihu: [9, 17, 5, 58, 77, 46, 0.61, 2, 2, 0, 0, 2],
    },
    them: [
      ['vexx', 17, 13, 7, 103, 53, 60, 1.11],
      ['rook', 16, 21, 3, 97, 32, 76, 0.9],
      ['kor', 16, 14, 4, 96, 30, 79, 1.01],
      ['n0va', 13, 15, 6, 81, 43, 71, 0.86],
      ['brkn', 10, 13, 7, 56, 53, 70, 0.73],
    ],
    plays: [['zyr0', 'anb2-zyr01', 2], ['frostbyte', 'anb2-0', 9], ['mihu', 'anb2-mihu0', 12], ['zyr0', 'anb2-zyr00', 16]],
  },
  {
    id: 'mrg3',
    opponent: { name: 'Copper Line', tag: 'CPR' },
    rounds: 'LCp1LCf0LCb0LCb0WCb1LCf0WCb1WCb1WCb1LCf1LCe0LCb1WTp1WTb0LTb0WTe0WTb0WTf1WTb1LTb0LTb1WTb0WTb1WTb1',
    lines: {
      frostbyte: [21, 17, 6, 81, 74, 48, 1.08, 3, 3, 0, 1, 2],
      mihu: [19, 17, 4, 107, 68, 45, 1.07, 1, 4, 0, 2, 1],
      d4n: [19, 12, 5, 98, 74, 32, 1.13, 1, 3, 0, 0, 3],
      kapa: [17, 19, 3, 91, 66, 43, 0.93, 4, 1, 0, 0, 2],
      zyr0: [15, 18, 8, 75, 76, 33, 0.88, 4, 0, 0, 2, 0],
    },
    them: [
      ['kor', 19, 16, 3, 101, 28, 77, 1.06],
      ['n0va', 17, 21, 2, 86, 37, 66, 0.88],
      ['pyro', 17, 15, 4, 94, 47, 80, 1],
      ['kvlt', 15, 18, 8, 74, 43, 72, 0.88],
      ['blitz', 15, 21, 3, 81, 41, 70, 0.8],
    ],
    plays: [['mihu', 'mrg3-mihu0', 10], ['frostbyte', 'mrg3-0', 13], ['kapa', 'mrg3-kapa0', 14], ['frostbyte', 'mrg3-1', 18]],
  },
  {
    id: 'inf2',
    rounds: 'LTp0LTe0WTb0WTb1WTb1WTb1WTb1WTb0WTb0WTb1LTb1LTf0WCp1WCb0LCb0WCb1LCe0WCb1WCf0',
    lines: {
      frostbyte: [19, 11, 5, 87, 84, 53, 1.31, 4, 1, 1, 1, 3],
      d4n: [14, 9, 6, 100, 77, 37, 1.1, 0, 3, 1, 2, 6],
      zyr0: [13, 15, 7, 85, 59, 43, 0.93, 0, 0, 1, 2, 0],
      mihu: [12, 13, 3, 85, 59, 50, 0.88, 4, 3, 2, 2, 4],
      kapa: [7, 12, 6, 53, 74, 54, 0.62, 1, 3, 0, 1, 5],
    },
    them: [
      ['vexx', 16, 16, 2, 104, 54, 77, 1.05],
      ['m0ss', 12, 13, 7, 81, 34, 57, 0.91],
      ['mav', 11, 13, 3, 69, 45, 79, 0.8],
      ['ash3', 11, 11, 7, 77, 55, 66, 0.89],
      ['wr4ith', 10, 12, 5, 66, 39, 61, 0.78],
    ],
    plays: [['mihu', 'inf2-mihu0', 2], ['d4n', 'inf2-d4n0', 3], ['frostbyte', 'inf2-0', 5], ['frostbyte', 'inf2-1', 6], ['frostbyte', 'inf2-2', 10], ['zyr0', 'inf2-zyr00', 19]],
  },
  {
    id: 'vtg4',
    opponent: { name: 'Low Tide', tag: 'LOW' },
    rounds: 'LCp1WCf1LCe0LCb0LCf0LCb0LCb0WCb1LCb0WCb1LCb0WCb1WTp1WTb0WTb1WTb1LTb0WTb1LTb0WTb1LTb0WTb0WTb0WTb0',
    lines: {
      frostbyte: [22, 18, 3, 80, 72, 50, 1.09, 3, 3, 1, 2, 2],
      zyr0: [17, 13, 5, 92, 77, 53, 1.03, 3, 3, 0, 0, 1],
      mihu: [16, 13, 6, 90, 77, 38, 1, 2, 2, 0, 1, 4],
      d4n: [15, 12, 8, 83, 69, 43, 0.98, 1, 3, 0, 0, 3],
      kapa: [11, 16, 7, 64, 59, 31, 0.72, 1, 3, 0, 0, 4],
    },
    them: [
      ['echo', 16, 14, 8, 89, 50, 79, 1],
      ['hexa', 15, 13, 3, 81, 46, 63, 0.91],
      ['rook', 15, 18, 8, 79, 39, 72, 0.89],
      ['vexx', 13, 19, 6, 64, 40, 56, 0.75],
      ['brkn', 13, 17, 2, 72, 32, 74, 0.75],
    ],
    plays: [['d4n', 'vtg4-d4n0', 1], ['frostbyte', 'vtg4-0', 2], ['mihu', 'vtg4-mihu0', 9], ['frostbyte', 'vtg4-1', 13], ['kapa', 'vtg4-kapa1', 18], ['kapa', 'vtg4-kapa0', 22]],
  },
  {
    id: 'anb3',
    opponent: { name: 'Cold Front', tag: 'CLD' },
    rounds: 'WCp1LCb0LCb0WCb1LCf0WCb1LCf1WCb0LCf1WCb1LCb1WCe1LTp0WTf0WTb1WTb1WTb1WTf1LTb1WTb1WTb1LTf0',
    lines: {
      frostbyte: [20, 15, 6, 82, 77, 45, 1.12, 4, 2, 0, 1, 2],
      zyr0: [18, 11, 4, 108, 63, 54, 1.17, 4, 2, 1, 1, 2],
      mihu: [17, 16, 2, 96, 61, 45, 1.01, 5, 1, 0, 0, 3],
      d4n: [16, 16, 4, 88, 69, 32, 0.97, 1, 1, 0, 1, 5],
      kapa: [11, 12, 3, 70, 59, 43, 0.77, 1, 1, 0, 0, 3],
    },
    them: [
      ['r1ver', 19, 17, 8, 107, 45, 64, 1.16],
      ['ash3', 15, 18, 5, 93, 36, 67, 0.92],
      ['d1sc', 13, 15, 6, 77, 38, 76, 0.85],
      ['brkn', 12, 20, 5, 71, 36, 73, 0.72],
      ['echo', 11, 12, 6, 69, 32, 59, 0.8],
    ],
    plays: [['frostbyte', 'anb3-0', 1], ['zyr0', 'anb3-zyr00', 2], ['d4n', 'anb3-d4n0', 5], ['frostbyte', 'anb3-1', 15], ['d4n', 'anb3-d4n1', 17], ['kapa', 'anb3-kapa0', 22]],
  },
  {
    id: 'mrg4',
    rounds: 'WCp1WCb0WCf1LCb1LCb0LCb0LCb0LCb0LCb0WCb1WCb1LCe0WTp1LTb0WTf1LTb0LTb1LTb0LTb0LTf0',
    lines: {
      d4n: [15, 16, 4, 100, 58, 42, 0.99, 0, 0, 0, 0, 5],
      frostbyte: [13, 17, 5, 64, 60, 46, 0.74, 2, 4, 0, 2, 3],
      zyr0: [11, 13, 5, 70, 75, 47, 0.8, 4, 2, 0, 0, 2],
      kapa: [10, 11, 3, 61, 75, 46, 0.75, 1, 1, 0, 2, 3],
      mihu: [9, 14, 6, 59, 80, 50, 0.68, 1, 5, 0, 0, 2],
    },
    them: [
      ['vexx', 17, 10, 4, 111, 47, 64, 1.2],
      ['lyn', 16, 12, 6, 101, 34, 72, 1.12],
      ['kvlt', 16, 12, 3, 107, 35, 74, 1.1],
      ['r1ver', 12, 9, 3, 71, 51, 66, 0.9],
      ['d1sc', 10, 15, 2, 64, 33, 60, 0.68],
    ],
    plays: [['mihu', 'mrg4-mihu0', 6], ['zyr0', 'mrg4-zyr00', 11], ['kapa', 'mrg4-kapa0', 19]],
  },
  {
    id: 'anc2',
    rounds: 'LCp0LCf0WCb1LCb0LCe0WCb0LCb0WCb0WCb1WCb0LCf0LCe0LTp1WTf1LTb0WTb1LTb0WTb0WTb1WTf1LTb0WTb1WTb1LTb0WCe1',
    lines: {
      frostbyte: [24, 19, 5, 91, 75, 50, 1.2, 5, 3, 1, 2, 1],
      d4n: [19, 15, 2, 95, 72, 36, 1.04, 1, 0, 0, 2, 2],
      mihu: [18, 16, 3, 94, 69, 47, 0.99, 1, 8, 0, 1, 4],
      zyr0: [12, 16, 6, 57, 65, 55, 0.73, 2, 0, 0, 1, 1],
      kapa: [11, 15, 6, 58, 72, 35, 0.7, 1, 4, 1, 2, 2],
    },
    them: [
      ['tarn', 19, 17, 8, 100, 52, 59, 1.08],
      ['kvlt', 18, 14, 7, 95, 47, 77, 1.06],
      ['m0ss', 16, 19, 5, 82, 52, 71, 0.87],
      ['brkn', 16, 16, 8, 78, 46, 80, 0.94],
      ['lyn', 12, 18, 7, 59, 34, 62, 0.71],
    ],
    plays: [['frostbyte', 'anc2-0', 3], ['kapa', 'anc2-kapa0', 9], ['d4n', 'anc2-d4n0', 13], ['frostbyte', 'anc2-1', 18], ['mihu', 'anc2-mihu0', 19], ['zyr0', 'anc2-zyr00', 22], ['frostbyte', 'anc2-2', 23], ['mihu', 'anc2-mihu1', 25]],
  },
]

/** The team's montages so far. `madeOn` null: made today. */
export const SAMPLE_TEAM_MONTAGES: readonly SeedTeamMontage[] = [
  {
    id: 'w30',
    title: 'Week of 30 Nov',
    matchIds: ['vtg', 'mrg', 'anb', 'inf1'],
    plays: [['zyr0', 'y1'], ['frostbyte', 'a1'], ['d4n', 'mrg-d4n1'], ['kapa', 'mrg-kapa0'], ['zyr0', 'mrg-zyr00'], ['mihu', 'h1'], ['mihu', 'h2'], ['frostbyte', 'p3'], ['frostbyte', 'p6'], ['kapa', 'k1']],
    madeOn: null,
  },
  {
    id: 'cpr',
    title: 'Copper Line scrim',
    matchIds: ['mrg3'],
    plays: [['mihu', 'mrg3-mihu0'], ['frostbyte', 'mrg3-0'], ['kapa', 'mrg3-kapa0'], ['frostbyte', 'mrg3-1']],
    madeOn: '2026-11-16',
  },
  {
    id: 'w23',
    title: 'Week of 23 Nov',
    matchIds: ['vtg2', 'nuk', 'mrg2'],
    plays: [['d4n', 'mrg2-d4n1'], ['zyr0', 'mrg2-zyr00'], ['mihu', 'nuk-mihu0'], ['d4n', 'nuk-d4n0'], ['frostbyte', 'vtg2-0'], ['frostbyte', 'vtg2-2'], ['zyr0', 'vtg2-zyr00'], ['frostbyte', 'vtg2-3']],
    madeOn: '2026-11-29',
  },
]

/** The teammate whose link the sample shows first, and the demo it comes from. */
export const SAMPLE_CLAIM = { matchId: 'vtg', name: 'mihu', from: 'frostbyte' } as const
