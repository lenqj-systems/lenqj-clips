import { providers, type ProviderDefinition } from '../../../config/providers'
import { CodeRejected, codeProblems, type Connection } from '../../../domain/connections'
import type { ProviderId } from '../../../domain/types'
import type { ConnectionsData } from '../../areas/connections'
import type { SampleContext } from '../context'
import { SAMPLE_CODES, SAMPLE_EXPIRED_CODES, type SampleConnectStart } from './connectionsSeed'

interface CodesState {
  method: 'codes'
  status: 'off' | 'linked' | 'needs-code'
  codes: Record<string, string>
  stale?: { field: string; value: string }
  messages: boolean
}

interface ExtensionState {
  method: 'extension'
  status: 'off' | 'linked'
}

type State = CodesState | ExtensionState

/** `?connect=off` or `?connect=needs-code` starts the sample there, for screenshots. */
function startFromAddress(): SampleConnectStart | undefined {
  const value = typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get('connect')
  return value === 'off' || value === 'needs-code' ? value : undefined
}

function initialState(provider: ProviderDefinition, start: SampleConnectStart): State | undefined {
  const connect = provider.connect
  if (!connect) return undefined
  if (connect.method === 'extension') return { method: 'extension', status: start === 'linked' ? 'linked' : 'off' }
  const saved = SAMPLE_CODES[provider.id] ?? {}
  if (start === 'off') return { method: 'codes', status: 'off', codes: {}, messages: true }
  if (start === 'needs-code') {
    const expired = SAMPLE_EXPIRED_CODES[provider.id]
    return {
      method: 'codes',
      status: 'needs-code',
      codes: expired ? { ...saved, [expired.field]: expired.value } : saved,
      ...(expired ? { stale: expired } : {}),
      messages: true,
    }
  }
  return { method: 'codes', status: 'linked', codes: saved, messages: true }
}

/**
 * The Connect area's sample answers, kept in memory. Steam and FACEIT start linked, as the sample
 * session says; checking codes, yes or no, takes one step of the pretend server, even while it holds still.
 */
export function createSampleConnections(ctx: SampleContext, start: SampleConnectStart = startFromAddress() ?? 'linked'): ConnectionsData {
  const states = new Map<ProviderId, State>()
  for (const provider of providers.list()) {
    const state = initialState(provider, start)
    if (!state) continue
    states.set(provider.id, state)
    if (state.status === 'linked') ctx.linked.add(provider.id)
    else ctx.linked.delete(provider.id)
  }

  const timers = new Set<ReturnType<typeof setTimeout>>()
  ctx.onDispose(() => {
    timers.forEach((timer) => clearTimeout(timer))
    timers.clear()
  })
  const later = (run: () => void) => {
    const timer = setTimeout(() => {
      timers.delete(timer)
      run()
    }, ctx.tickMs)
    timers.add(timer)
  }

  const stateOf = (provider: ProviderId): State => {
    const state = states.get(provider)
    if (!state) throw new Error(`${provider} does not bring matches in.`)
    return state
  }

  const setLinked = (provider: ProviderId, linked: boolean) => {
    if (linked) ctx.linked.add(provider)
    else ctx.linked.delete(provider)
    ctx.emit('connections', 'session')
  }

  const latestMatchId = (provider: ProviderDefinition): string | undefined =>
    ctx.library().matches.find((match) => provider.sources.includes(match.sourceId))?.id

  return {
    getConnections() {
      const connections: Connection[] = []
      for (const provider of providers.list()) {
        const state = states.get(provider.id)
        if (!state) continue
        if (state.method === 'extension') {
          connections.push({ provider: provider.id, method: 'extension', status: state.status })
          continue
        }
        const latest = state.status === 'linked' ? latestMatchId(provider) : undefined
        connections.push({
          provider: provider.id,
          method: 'codes',
          status: state.status,
          codes: { ...state.codes },
          ...(state.stale ? { stale: { ...state.stale } } : {}),
          messages: state.messages,
          ...(latest ? { latestMatchId: latest } : {}),
        })
      }
      return Promise.resolve(connections)
    },

    linkCodes(provider, codes) {
      const state = stateOf(provider)
      const connect = providers.get(provider).connect
      if (state.method !== 'codes' || connect?.method !== 'codes') return Promise.reject(new Error(`${provider} does not link with codes.`))

      // The provider's answer, after a step: a code of the wrong shape, or one it stopped accepting, is turned down.
      const expired = SAMPLE_EXPIRED_CODES[provider]
      const problems = codeProblems(connect.codes, codes, expired)
      const first = connect.codes.find((field) => problems[field.id])

      return new Promise<void>((resolve, reject) => {
        later(() => {
          if (first) {
            reject(new CodeRejected(first.id, problems[first.id] ?? first.invalid))
            return
          }
          states.set(provider, { method: 'codes', status: 'linked', codes: { ...codes }, messages: state.messages })
          setLinked(provider, true)
          resolve()
        })
      })
    },

    unlink(provider) {
      const state = stateOf(provider)
      states.set(provider, state.method === 'codes' ? { method: 'codes', status: 'off', codes: {}, messages: state.messages } : { method: 'extension', status: 'off' })
      setLinked(provider, false)
      return Promise.resolve()
    },

    setMessages(provider, on) {
      const state = stateOf(provider)
      if (state.method !== 'codes') return Promise.reject(new Error(`${provider} sends no messages.`))
      states.set(provider, { ...state, messages: on })
      ctx.emit('connections')
      return Promise.resolve()
    },

    setExtension(provider, added) {
      const state = stateOf(provider)
      if (state.method !== 'extension') return Promise.reject(new Error(`${provider} has no extension.`))
      states.set(provider, { method: 'extension', status: added ? 'linked' : 'off' })
      setLinked(provider, added)
      return Promise.resolve()
    },
  }
}
