import type { Connection } from '../../domain/connections'
import type { ProviderId } from '../../domain/types'

/**
 * Connect: where matches come in from on their own: Steam match codes and the FACEIT extension.
 * Screens reach it as `adapter.connections`; changes are announced under 'connections', and
 * under 'session' when the linked accounts change.
 */
export interface ConnectionsData {
  /** One entry per provider that can bring matches in, in the providers' order. */
  getConnections(): Promise<readonly Connection[]>
  /**
   * Checks the codes with the provider and starts bringing matches in. Rejects with
   * CodeRejected (domain/connections) when the provider turns one of them down.
   */
  linkCodes(provider: ProviderId, codes: Readonly<Record<string, string>>): Promise<void>
  /** Stops bringing matches in and forgets the codes. */
  unlink(provider: ProviderId): Promise<void>
  /** A message on the provider when plays are ready. */
  setMessages(provider: ProviderId, on: boolean): Promise<void>
  /** The player added or removed our browser extension. */
  setExtension(provider: ProviderId, added: boolean): Promise<void>
}
