import { montageName, type MontageStatus, type OwnMontage } from '../../../domain/studio'
import type { Play } from '../../../domain/types'
import type { SampleContext } from '../context'
import { SAMPLE_MONTAGES } from './studioSeed'

/** What the engine puts around the plays, an opening and an end, in seconds. */
const AROUND_SEC = 9

interface Entry extends Omit<OwnMontage, 'status'> {
  step: Exclude<MontageStatus['kind'], 'failed'>
  /** It was out before, so stopping it now leaves that one. */
  wasOut: boolean
}

export interface SampleMontages {
  /** The newest first. */
  list(): OwnMontage[]
  /** Puts a new montage in line. Without a title it is named by its plays. */
  begin(playIds: readonly string[], title?: string): string
  /** Starts making one right away. The same plays again are the same montage, made once more. */
  remake(playIds: readonly string[], title?: string): string
  /** Takes it a step further: from the line to being made, then out. */
  moveOn(id: string): void
  /** Stops one that is being made. */
  stop(id: string): void
  remove(id: string): void
}

/** The montages the sample player put together. What is out can be posted and shared like any other. */
export function createSampleMontages(ctx: SampleContext): SampleMontages {
  let entries: Entry[] = []
  let count = 0

  const changed = () => ctx.emit('studio')
  const find = (id: string) => entries.find((entry) => entry.id === id)
  const change = (id: string, to: Partial<Entry>) => {
    entries = entries.map((entry) => (entry.id === id ? { ...entry, ...to } : entry))
  }

  const playsOf = (playIds: readonly string[]) => {
    const { plays } = ctx.library()
    return playIds.flatMap((id): Play[] => (plays[id] ? [plays[id]] : []))
  }
  const samePlays = (one: readonly string[], other: readonly string[]) => [...one].sort().join() === [...other].sort().join()

  const entry = (playIds: readonly string[], step: Entry['step'], title: string | undefined, madeAt: string): Entry => {
    const picked = playsOf(playIds)
    const best = picked.reduce<Play | undefined>((most, play) => (most && most.kills >= play.kills ? most : play), undefined)
    if (!best) throw new Error('A montage needs plays.')
    count += 1
    return {
      id: `mix-${count}`,
      title: title || montageName(picked),
      playIds: picked.map((play) => play.id),
      picture: best.picture,
      durationSec: picked.reduce((sum, play) => sum + play.durationSec, AROUND_SEC),
      madeAt,
      step,
      wasOut: false,
    }
  }

  /** Lets the rest of the sample find it. */
  const bringOut = ({ id, title, picture, durationSec, playIds }: Entry) => {
    const [first, ...others] = playsOf(playIds)
    if (!first) return
    const { gameId, mapId } = first
    const oneMap = others.every((play) => play.mapId === mapId)
    ctx.studioMontages.set(id, { id, title, picture, durationSec, playIds, gameId, mapId: oneMap ? mapId : undefined })
  }

  for (const seed of SAMPLE_MONTAGES) {
    const made = entry(seed.playIds, 'ready', seed.title, new Date(ctx.startedAt - seed.madeDaysAgo * 86_400_000).toISOString())
    entries = [...entries, made]
    bringOut(made)
  }

  /** At the top of the list, in the place of the one it was before. */
  const put = (next: Entry): string => {
    entries = [next, ...entries.filter((entry) => entry.id !== next.id)]
    changed()
    return next.id
  }

  const status = (entry: Entry): MontageStatus => {
    if (entry.step === 'ready') return { kind: 'ready', posted: ctx.publicVideos.get(entry.id) !== undefined }
    if (entry.step === 'making') return { kind: 'making' }
    return { kind: 'waiting', ahead: entries.slice(entries.indexOf(entry) + 1).filter((other) => other.step !== 'ready').length }
  }

  return {
    list: () =>
      entries.map((entry) => {
        const { id, title, playIds, picture, durationSec, madeAt } = entry
        return { id, title, playIds, picture, durationSec, madeAt, status: status(entry) }
      }),
    begin: (playIds, title) => put(entry(playIds, 'waiting', title, new Date().toISOString())),
    remake(playIds, title) {
      const known = entries.find((entry) => samePlays(entry.playIds, playIds))
      const next = entry(playIds, 'making', title, new Date().toISOString())
      return put(known ? { ...next, id: known.id, wasOut: known.step === 'ready' } : next)
    },
    moveOn(id) {
      const entry = find(id)
      if (!entry || entry.step === 'ready') return
      change(id, { step: entry.step === 'waiting' ? 'making' : 'ready' })
      const now = find(id)
      if (now?.step === 'ready') bringOut(now)
      changed()
    },
    stop(id) {
      const entry = find(id)
      if (!entry || entry.step === 'ready') return
      if (entry.wasOut) change(id, { step: 'ready' })
      else entries = entries.filter((other) => other.id !== id)
      changed()
    },
    remove(id) {
      if (!find(id)) return
      entries = entries.filter((entry) => entry.id !== id)
      ctx.studioMontages.delete(id)
      ctx.publicVideos.remove(id)
      changed()
    },
  }
}
