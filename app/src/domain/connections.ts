import type { CodeFieldDefinition } from '../config/providers'
import type { ProviderId } from './types'

/** Whether matches come in from a provider on their own. */
export type ConnectionStatus = 'off' | 'linked' | 'needs-code'

/** A provider linked with codes the player copied from it (Steam). */
export interface CodesConnection {
  provider: ProviderId
  method: 'codes'
  status: ConnectionStatus
  /** The codes we keep, by field: shown again when one of them stops working. */
  codes: Readonly<Record<string, string>>
  /** The saved code the provider stopped accepting, while the status is 'needs-code'. */
  stale?: { field: string; value: string }
  /** A message on the provider when plays are ready. */
  messages: boolean
  /** The newest match that came in this way. */
  latestMatchId?: string
}

/** A provider whose matches our browser extension sends (FACEIT). */
export interface ExtensionConnection {
  provider: ProviderId
  method: 'extension'
  status: 'off' | 'linked'
}

export type Connection = CodesConnection | ExtensionConnection

/** The provider turned a code down: the field it belongs to and the line to show under it. */
export class CodeRejected extends Error {
  readonly field: string

  constructor(field: string, message: string) {
    super(message)
    this.name = 'CodeRejected'
    this.field = field
  }
}

/** What is wrong with a pasted code, in one plain sentence, or undefined when it looks right. */
export function codeProblem(field: CodeFieldDefinition, value: string, stale?: string): string | undefined {
  const code = value.trim()
  if (!code) return field.missing
  if (!field.pattern.test(code)) return field.invalid
  if (stale !== undefined && field.stale && code === stale.trim()) return field.stale
  return undefined
}

/** The problems of every field, by field id; empty when all of them look right. */
export function codeProblems(
  fields: readonly CodeFieldDefinition[],
  values: Readonly<Record<string, string>>,
  stale?: { field: string; value: string },
): Record<string, string> {
  const problems: Record<string, string> = {}
  for (const field of fields) {
    const problem = codeProblem(field, values[field.id] ?? '', stale?.field === field.id ? stale.value : undefined)
    if (problem) problems[field.id] = problem
  }
  return problems
}
