import type { GameId } from '../contract.ts'
import { cs2 } from './cs2.ts'
import type { GameRules } from './types.ts'

export type { GameRules } from './types.ts'

/** The games the server takes demos from. A second game is one more entry here, and one in the site's config. */
export const games: readonly GameRules[] = [cs2]

export function gameOf(id: GameId): GameRules | undefined {
  return games.find((game) => game.id === id)
}

/** The game whose demos come in files with this name, if any. */
export function gameForFile(fileName: string): GameRules | undefined {
  const name = fileName.toLowerCase()
  return games.find((game) => game.demoEndings.some((ending) => name.endsWith(ending)))
}
