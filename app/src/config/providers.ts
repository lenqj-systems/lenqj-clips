import type { ProviderId, SourceId } from '../domain/types'
import { createRegistry } from './registry'
import { offered, type Part } from './site'

/** One code a player copies from the provider and pastes on Connect. */
export interface CodeFieldDefinition {
  id: string
  label: string
  placeholder: string
  /** What a well-formed code looks like. The provider still has the last word. */
  pattern: RegExp
  /** The line under the field when it is empty. */
  missing: string
  /** The line under the field when the code has the wrong shape. */
  invalid: string
  /** The line under the field when the provider says this code no longer works. */
  stale?: string
}

/** Matches come in through codes the player copies from the provider once. */
export interface CodesConnect {
  method: 'codes'
  /** What comes in this way: "Premier and Competitive matches in CS2." */
  brings: string
  codes: readonly CodeFieldDefinition[]
  /** Where the provider shows the codes. */
  help: { label: string; url: string }
  link: string
  /** The button when a saved code stopped working. */
  save: string
  unlink: string
  /** A message on the provider when plays are ready, and what the player does to get it. */
  messages: { label: string; on: string }
}

/** Matches come in through our browser extension. */
export interface ExtensionConnect {
  method: 'extension'
  brings: string
  add: string
  /** What happens once it is added. */
  added: string
  remove: string
  /** A phone cannot add an extension: this line stands in for the button. */
  elsewhere: string
}

export type ProviderConnect = CodesConnect | ExtensionConnect

export interface ProviderDefinition {
  id: ProviderId
  /** The part of the platform that brings it; left out for one that is always there (config/site.ts). */
  part?: Part
  name: string
  /** The sign-in button. */
  signIn: string
  /** Where a match from this provider says it was played. */
  sources: readonly SourceId[]
  /** How its matches come in on their own; left out for a provider that only signs in. */
  connect?: ProviderConnect
}

const STEAM_CODES_HELP = 'https://help.steampowered.com/en/wizard/HelpWithGameIssue/?appid=730&issueid=128'

const PROVIDERS: readonly ProviderDefinition[] = [
  {
    id: 'steam',
    name: 'Steam',
    signIn: 'Sign in with Steam',
    sources: ['premier'],
    connect: {
      method: 'codes',
      brings: 'Premier and Competitive matches in CS2.',
      codes: [
        {
          id: 'history',
          label: 'Match history code',
          placeholder: 'AAAA-AAAAA-AAAA',
          pattern: /^[A-Z0-9]{4}-[A-Z0-9]{5}-[A-Z0-9]{4}$/i,
          missing: 'Paste your match history code.',
          invalid: 'That doesn’t look like a match history code.',
        },
        {
          id: 'match',
          label: 'Newest match code',
          placeholder: 'CSGO-XXXXX-XXXXX-XXXXX-XXXXX-XXXXX',
          pattern: /^CSGO(-[A-Z0-9]{5}){5}$/i,
          missing: 'Paste the code of your newest match.',
          invalid: 'Match codes start with CSGO-.',
          stale: 'This code stopped working. Paste the code of your newest match.',
        },
      ],
      help: { label: 'Get both codes on Steam', url: STEAM_CODES_HELP },
      link: 'Link Steam',
      save: 'Save the new code',
      unlink: 'Unlink Steam',
      messages: { label: 'Message me on Steam when plays are ready', on: 'Accept the friend request from Lenqj on Steam.' },
    },
  },
  {
    id: 'faceit',
    part: 'faceit',
    name: 'FACEIT',
    signIn: 'Sign in with FACEIT',
    sources: ['faceit'],
    connect: {
      method: 'extension',
      brings: 'Our browser extension sends your FACEIT demos here when a match ends.',
      add: 'Add the extension',
      added: 'New FACEIT matches come in on their own.',
      remove: 'Remove the extension',
      elsewhere: 'Add it on your computer.',
    },
  },
]

/** The accounts a player signs in with and links matches from. Steam comes first: any site can offer it. */
export const providers = createRegistry(
  'sign-in provider',
  PROVIDERS.filter((provider) => offered(provider.part)),
)
