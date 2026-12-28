import path from 'node:path'
import type { MatchTeam, WireLibrary } from '../src/contract.ts'
import type { MatchFacts } from '../src/games/facts.ts'
import { claimed, D4N, demoFile, facts, FROSTBYTE, KAPA, MIHU, play, row, signedIn, startServer, ZYR0 } from './server.ts'

/** Five who play together, and a demo of theirs on the site. */

/** The whole five: frostbyte uploads, zyr0 and mihu and kapa have plays, d4n has none. */
export const FIVE = [row(MIHU, 'mihu', 14, 15), row(FROSTBYTE, 'frostbyte', 24, 12), row(ZYR0, 'zyr0', 19, 14), row(D4N, 'd4n', 9, 16), row(KAPA, 'kapa', 14, 13)]
export const PLAYS: Readonly<Record<string, MatchFacts['plays']>> = {
  [ZYR0]: [play(4), play(17, 4)],
  [MIHU]: [play(2), play(9, 5), play(12)],
  [KAPA]: [play(20, 4)],
}
export const BOTH = ['demo', 'team']

export const matchOfFive = (change: Partial<MatchFacts> = {}) => facts({ team: FIVE, ...change })

/** frostbyte's demo with their own plays out, and the teammates' next in line. */
export async function withOwnPlays({ change = {}, env = {} }: { change?: Partial<MatchFacts>; env?: Record<string, string> } = {}) {
  const server = startServer(env)
  const browser = await signedIn(server, FROSTBYTE, 'frostbyte')
  const { demo } = await browser.upload(demoFile())
  const worker = server.worker()
  const match = matchOfFive(change)
  await worker.work(await claimed(server), match)
  const library = await browser.get<WireLibrary>('/api/library')
  const matchId = library.matches[0]?.id ?? ''
  const team = async () => {
    const answer = await browser.get<MatchTeam | null>(`/api/team/matches/${matchId}`)
    if (!answer) throw new Error('the match shows no team')
    return answer
  }
  const mate = async (name: string) => {
    const found = (await team()).mates.find((one) => one.name === name)
    if (!found) throw new Error(`${name} is not on the team`)
    return found
  }
  return { server, browser, worker, demo, match, matchId, team, mate, file: path.join(server.dataDir, 'demos', demo.id) }
}

/** The same with everything done. */
export async function withTeam(options: Parameters<typeof withOwnPlays>[0] = {}) {
  const made = await withOwnPlays(options)
  await made.worker.teamWork(await claimed(made.server, BOTH), made.match, PLAYS)
  return made
}
