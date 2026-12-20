import { createRegistry } from '../registry'
import { cs2 } from './cs2'
import type { GameDefinition } from './types'

export type { GameDefinition, MapDefinition, PlayKindDefinition, SourceDefinition, StatDefinition } from './types'

/** The games the platform supports. Adding one is a new definition registered here. */
export const games = createRegistry<GameDefinition>('game', [cs2])

/**
 * Game pickers, game filters and game labels appear only once two games are supported;
 * until then a clip names its map instead (DESIGN.md).
 */
export function showsGameChoice(): boolean {
  return games.size > 1
}

/** The game whose demos come in files with this name, if any. */
export function gameForFile(fileName: string): GameDefinition | undefined {
  const name = fileName.toLowerCase()
  return games.list().find((game) => game.demoFiles.extensions.some((ending) => name.endsWith(ending)))
}

/** The file endings the picker offers: the last part of every game's demo endings. */
export function demoFileAccept(): string {
  const endings = new Set<string>()
  for (const game of games.list()) {
    for (const ending of game.demoFiles.extensions) endings.add(ending.slice(ending.lastIndexOf('.')))
  }
  return [...endings].join(',')
}

/** "CS2" while there is one game; "a demo" reads the same once there are more. */
export function demoNoun(): string {
  const [only] = games.list()
  return games.size === 1 && only ? `${only.shortName} demo` : 'demo'
}
