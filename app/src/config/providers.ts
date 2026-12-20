import type { ProviderId } from '../domain/types'
import { createRegistry } from './registry'

export interface ProviderDefinition {
  id: ProviderId
  name: string
  /** The sign-in button. */
  signIn: string
}

/** The accounts a player signs in with. Steam comes first: any site can offer it. */
export const providers = createRegistry<ProviderDefinition>('sign-in provider', [
  { id: 'steam', name: 'Steam', signIn: 'Sign in with Steam' },
  { id: 'faceit', name: 'FACEIT', signIn: 'Sign in with FACEIT' },
])
