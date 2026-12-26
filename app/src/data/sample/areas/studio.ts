import { games } from '../../../config/games'
import { amount, count } from '../../../domain/format'
import { matchTitle, roundFacts } from '../../../domain/library'
import {
  DEFAULT_SETTINGS,
  type Edit,
  type EditSlot,
  type FeedKill,
  type MatchKills,
  type Mix,
  type StudioVideo,
  type VideoJob,
  type VideoRef,
  type VideoSettings,
  cutLength,
} from '../../../domain/studio'
import type { Match, Play } from '../../../domain/types'
import type { StudioData } from '../../areas/studio'
import type { SampleContext } from '../context'
import { NEXT_VIDEOS, planStoreFor } from './planStore'
import { SAMPLE_KILLS } from './studioKills'
import { createSampleMontages } from './studioMontages'
import { EDIT_KINDS, SAMPLE_EDITS, SAMPLE_LOADOUT_GROUPS, SAMPLE_LOADOUT_PICKS, SAMPLE_MUSIC, type SeedEdit, waveOf } from './studioSeed'

interface VideoState {
  settings?: VideoSettings
  everyVideo: boolean
  /** What the made video has: its look, and what is in it. */
  made?: { settings: VideoSettings; content: string }
  job: VideoJob
  /** The making took one of the month's videos, given back if it is cancelled. */
  charged: boolean
  /** The montage on the player's list this is making. */
  montageId?: string | undefined
  later: boolean
  timer?: ReturnType<typeof setInterval>
}

/** One key per screen's video, whatever is in it. */
function refKey(ref: VideoRef): string {
  switch (ref.kind) {
    case 'play':
      return `play:${ref.playId}`
    case 'montage':
      return `montage:${ref.montageId}`
    case 'edit':
      return `edit:${ref.editId}`
    case 'mix':
      return 'mix'
    case 'cut':
      return `cut:${ref.matchId}`
  }
}

const sorted = (ids: readonly string[]) => [...ids].sort().join(',')
const zoneIdOf = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-')

/** Best play first, then the most kills; otherwise the library's order. */
function strongestFirst(plays: readonly Play[]): Play[] {
  return plays
    .map((play, index) => ({ play, index }))
    .sort((a, b) => Number(b.play.best) - Number(a.play.best) || b.play.kills - a.play.kills || a.index - b.index)
    .map(({ play }) => play)
}

/**
 * Fills an edit's spots with the strongest plays that fit, the rarest kind choosing first. A spot
 * the player has made or swapped keeps its play (`pins`), so new demos never change an edit under them.
 */
function fillEdit(seed: SeedEdit, plays: readonly Play[], pins: readonly (string | undefined)[] = []): Edit {
  const strong = strongestFirst(plays)
  const byId = new Map(strong.map((play) => [play.id, play]))
  const fitting = (kind: SeedEdit['slots'][number]) => strong.filter((play) => EDIT_KINDS[kind].fits(play))
  const used = new Set<string>()
  const slots: EditSlot[] = seed.slots.map((kind) => ({ noun: EDIT_KINDS[kind].noun, swappable: false }))
  seed.slots.forEach((kind, i) => {
    const pinned = byId.get(pins[i] ?? '')
    if (!pinned || used.has(pinned.id) || !EDIT_KINDS[kind].fits(pinned)) return
    used.add(pinned.id)
    slots[i] = { ...slots[i]!, playId: pinned.id }
  })
  const order = seed.slots.map((_, i) => i).sort((a, b) => fitting(seed.slots[a]!).length - fitting(seed.slots[b]!).length)
  for (const i of order) {
    if (slots[i]!.playId) continue
    const pick = fitting(seed.slots[i]!).find((play) => !used.has(play.id))
    if (!pick) continue
    used.add(pick.id)
    slots[i] = { ...slots[i]!, playId: pick.id }
  }
  // A spot can swap when another play of its kind is not in a spot already.
  seed.slots.forEach((kind, i) => {
    const own = slots[i]!.playId
    if (own) slots[i] = { ...slots[i]!, swappable: fitting(kind).some((play) => play.id !== own && !used.has(play.id)) }
  })
  const kinds = [...new Set(seed.slots)]
  const lacking = kinds.find((kind) => fitting(kind).length < seed.slots.filter((k) => k === kind).length)
  return {
    id: seed.id,
    name: seed.name,
    genre: seed.genre,
    bpm: seed.bpm,
    lengthSec: seed.lengthSec,
    picture: seed.picture,
    wave: waveOf(seed.id),
    slots,
    short: lacking && {
      have: fitting(lacking).length,
      need: seed.slots.filter((k) => k === lacking).length,
      noun: EDIT_KINDS[lacking].noun,
    },
  }
}

/** The sample's Studio: edits filled from the library, drafts and videos kept in memory. */
export function createSampleStudio(ctx: SampleContext): StudioData {
  const plan = planStoreFor(ctx)
  const montages = createSampleMontages(ctx)
  const making = new Set<ReturnType<typeof setTimeout>>()
  /** The plays an edit keeps once the player has made or swapped it, spot by spot. */
  const pins = new Map<string, (string | undefined)[]>()
  let mix: Mix = { playIds: [], music: SAMPLE_MUSIC[0].id, title: '' }
  const cuts = new Map<string, { killIds: string[]; music: string }>()
  const videos = new Map<string, VideoState>()
  let defaults: VideoSettings = DEFAULT_SETTINGS
  let picks: Record<string, string> = { ...SAMPLE_LOADOUT_PICKS }

  const changed = () => ctx.emit('studio')
  ctx.onDispose(() => {
    videos.forEach((video) => clearInterval(video.timer))
    making.forEach((timer) => clearTimeout(timer))
  })

  /** Takes a montage from the line to its end, a step at a time. */
  const make = (id: string) => {
    for (const steps of ctx.paused ? [] : [1, 4]) {
      const timer = setTimeout(() => {
        making.delete(timer)
        montages.moveOn(id)
      }, steps * ctx.tickMs)
      making.add(timer)
    }
  }

  const library = () => ctx.library()
  const allPlays = () => {
    const { matches, plays } = library()
    return matches.flatMap((match) => match.playIds.map((id) => plays[id]).filter((play): play is Play => play !== undefined))
  }
  const matchOf = (id: string) => library().matches.find((match) => match.id === id)
  const montageOf = (id: string) => ctx.montages().find((montage) => montage.id === id)
  const musicName = (id: string) => SAMPLE_MUSIC.find((music) => music.id === id)?.name ?? ''

  const edit = (id: string) => {
    const seed = SAMPLE_EDITS.find((e) => e.id === id)
    return seed && fillEdit(seed, allPlays(), pins.get(id))
  }

  const roundKills = (match: Match, round: number): FeedKill[] => {
    const seed = SAMPLE_KILLS[match.id]
    const kills = seed?.rounds[round - 1]?.[2] ?? []
    return kills.map(([weapon = 0, victim = 0, headshot = 0]) => ({
      weapon: seed?.weapons[weapon] ?? '',
      victim: seed?.victims[victim] ?? '',
      headshot: headshot === 1,
    }))
  }

  const killsOf = (matchId: string): MatchKills | undefined => {
    const match = matchOf(matchId)
    const seed = SAMPLE_KILLS[matchId]
    if (!match || !seed) return undefined
    const hasPlan = Boolean(games.find(match.gameId)?.maps.find(match.mapId)?.plan)
    return {
      matchId,
      rounds: seed.rounds.map(([won, playId, kills], i) => ({
        n: i + 1,
        won: won === 1,
        side: seed.sides[i] === 'C' ? 'CT' : 'T',
        playId: playId || undefined,
        kills: kills.map(([weapon = 0, victim = 0, headshot = 0, area = 0, x, y], k) => {
          const name = seed.areas[area] ?? ''
          return {
            id: `r${i + 1}k${k + 1}`,
            n: k + 1,
            weapon: seed.weapons[weapon] ?? '',
            victim: seed.victims[victim] ?? '',
            headshot: headshot === 1,
            area: name,
            ...(hasPlan && x !== undefined && y !== undefined ? { zoneId: zoneIdOf(name), x, y } : {}),
          }
        }),
      })),
    }
  }

  /** What is in a video, for knowing whether it was made before: other plays make it a new video. */
  const contentOf = (ref: VideoRef): string | undefined => {
    switch (ref.kind) {
      case 'play':
        return library().plays[ref.playId] ? `play:${ref.playId}` : undefined
      case 'montage':
        return montageOf(ref.montageId) && `montage:${ref.montageId}`
      case 'edit': {
        const filled = edit(ref.editId)?.slots.flatMap((slot) => (slot.playId ? [slot.playId] : []))
        return filled && filled.length > 0 ? `edit:${ref.editId}:${sorted(filled)}` : undefined
      }
      case 'mix':
        return mix.playIds.length > 0 ? `mix:${sorted(mix.playIds)}` : undefined
      case 'cut': {
        const cut = cuts.get(ref.matchId)
        return cut && cut.killIds.length > 0 ? `cut:${ref.matchId}:${sorted(cut.killIds)}` : undefined
      }
    }
  }

  const stateOf = (ref: VideoRef): VideoState => {
    const key = refKey(ref)
    let video = videos.get(key)
    if (!video) {
      video = { everyVideo: false, job: { state: 'idle' }, charged: false, later: false }
      videos.set(key, video)
    }
    return video
  }

  /** What a video shows before its look: the title, the line under it and the preview's overlays. */
  const describe = (ref: VideoRef): Omit<StudioVideo, 'ref' | 'settings' | 'everyVideo' | 'made' | 'job' | 'later'> | undefined => {
    const { plays } = library()
    const playsOf = (ids: readonly string[]) => ids.map((id) => plays[id]).filter((play): play is Play => play !== undefined)
    const fromPlays = (list: Play[]) => {
      const first = strongestFirst(list)[0]
      const match = first && matchOf(first.matchId)
      return {
        kills: list.reduce((sum, play) => sum + play.kills, 0),
        feed: first && match ? roundKills(match, first.round) : [],
        weapon: first?.weapon ?? '',
        picture: first?.picture,
      }
    }
    switch (ref.kind) {
      case 'play': {
        const play = plays[ref.playId]
        const match = play && matchOf(play.matchId)
        if (!play || !match) return undefined
        return {
          title: play.title,
          facts: [matchTitle(match), ...roundFacts(play)],
          picture: play.picture,
          baseSec: play.durationSec,
          kills: play.kills,
          feed: roundKills(match, play.round),
          plate: [...roundFacts(play), count(play.kills, 'kill')],
          weapon: play.weapon,
        }
      }
      case 'montage': {
        const montage = montageOf(ref.montageId)
        if (!montage) return undefined
        const match = library().matches.find((m) => m.montage?.id === ref.montageId)
        const parts = fromPlays(playsOf(montage.playIds))
        return {
          title: match ? matchTitle(match) : montage.title,
          facts: ['Montage', amount(montage.playIds.length, 'play')],
          picture: montage.picture,
          baseSec: montage.durationSec,
          kills: parts.kills,
          feed: parts.feed,
          plate: ['Montage', count(montage.playIds.length, 'play')],
          weapon: parts.weapon,
        }
      }
      case 'edit': {
        const filled = edit(ref.editId)
        if (!filled) return undefined
        const parts = fromPlays(playsOf(filled.slots.flatMap((slot) => (slot.playId ? [slot.playId] : []))))
        return {
          title: filled.name,
          facts: [filled.genre, [String(filled.bpm), 'BPM'], amount(filled.slots.length, 'play')],
          picture: filled.picture,
          baseSec: filled.lengthSec,
          kills: parts.kills,
          feed: parts.feed,
          plate: [filled.genre, count(filled.slots.length, 'play')],
          weapon: parts.weapon,
        }
      }
      case 'mix': {
        const list = playsOf(mix.playIds)
        if (list.length === 0) return undefined
        const parts = fromPlays(list)
        const length = list.reduce((sum, play) => sum + play.durationSec, 0)
        return {
          title: mix.title || 'Your montage',
          facts: [amount(list.length, 'play'), musicName(mix.music)],
          picture: parts.picture ?? list[0]!.picture,
          baseSec: length,
          kills: parts.kills,
          feed: parts.feed,
          plate: [count(list.length, 'play'), count(parts.kills, 'kill')],
          weapon: parts.weapon,
        }
      }
      case 'cut': {
        const match = matchOf(ref.matchId)
        const cut = cuts.get(ref.matchId)
        const all = killsOf(ref.matchId)
        if (!match || !cut || cut.killIds.length === 0 || !all) return undefined
        const picked = new Set(cut.killIds)
        const rounds = all.rounds.filter((round) => round.kills.some((kill) => picked.has(kill.id)))
        const kills = rounds.flatMap((round) => round.kills.filter((kill) => picked.has(kill.id)))
        const length = cutLength(rounds.length, kills.length)
        const best = strongestFirst(playsOf(match.playIds))[0]
        return {
          title: matchTitle(match),
          facts: [amount(kills.length, 'kill'), amount(rounds.length, 'round'), musicName(cut.music)],
          picture: best?.picture ?? match.picture,
          baseSec: length,
          kills: kills.length,
          feed: kills.slice(0, 4).map(({ victim, weapon, headshot }) => ({ victim, weapon, headshot })),
          plate: [count(kills.length, 'kill'), count(rounds.length, 'round')],
          weapon: kills[0]?.weapon ?? '',
        }
      }
    }
  }

  const stop = (video: VideoState) => {
    clearInterval(video.timer)
    video.timer = undefined
    if (video.job.state !== 'idle') video.job = { state: 'idle' }
    if (video.montageId) montages.stop(video.montageId)
    video.montageId = undefined
  }

  /** What is in a video changed: a made one is no longer this video, and making stops. */
  const contentChanged = (ref: VideoRef) => {
    const video = videos.get(refKey(ref))
    if (video) stop(video)
  }

  return {
    getMontages: () => Promise.resolve(montages.list()),
    makeMontage: (playIds, title) => {
      const id = montages.begin(playIds, title)
      make(id)
      const montage = montages.list().find((one) => one.id === id)
      return montage ? Promise.resolve(montage) : Promise.reject(new Error('Nothing to make yet.'))
    },
    // Nothing breaks in the sample.
    retryMontage: () => Promise.resolve(),
    removeMontage: (id) => {
      montages.remove(id)
      return Promise.resolve()
    },

    getEdits: () => Promise.resolve(SAMPLE_EDITS.map((seed) => fillEdit(seed, allPlays(), pins.get(seed.id)))),
    swapEditPlay: (editId, slot) => {
      const seed = SAMPLE_EDITS.find((e) => e.id === editId)
      const current = edit(editId)
      const kind = seed?.slots[slot]
      if (!seed || !current || !kind) return Promise.reject(new Error('No such spot.'))
      const kept = current.slots.map((s) => s.playId)
      const others = new Set(kept.filter((id, i): id is string => i !== slot && id !== undefined))
      const candidates = strongestFirst(allPlays()).filter((play) => EDIT_KINDS[kind].fits(play) && !others.has(play.id))
      const next = candidates[(candidates.findIndex((play) => play.id === kept[slot]) + 1) % Math.max(1, candidates.length)]
      if (!next || next.id === kept[slot]) return Promise.resolve()
      kept[slot] = next.id
      pins.set(editId, kept)
      contentChanged({ kind: 'edit', editId })
      changed()
      return Promise.resolve()
    },

    getDrafts: () =>
      Promise.resolve({
        mix,
        cuts: Object.fromEntries([...cuts].map(([id, cut]) => [id, { killIds: [...cut.killIds], music: cut.music }])),
        music: SAMPLE_MUSIC,
      }),
    setMix: (next) => {
      const { plays } = library()
      const playIds = next.playIds.filter((id, i) => plays[id] && next.playIds.indexOf(id) === i)
      if (sorted(playIds) !== sorted(mix.playIds)) contentChanged({ kind: 'mix' })
      mix = { ...next, playIds }
      ctx.emit('drafts', 'studio')
      return Promise.resolve()
    },
    getMatchKills: (matchId) => Promise.resolve(killsOf(matchId)),
    setCut: (matchId, killIds, music) => {
      const known = new Set(killsOf(matchId)?.rounds.flatMap((round) => round.kills.map((kill) => kill.id)))
      const next = [...new Set(killIds)].filter((id) => known.has(id))
      if (sorted(next) !== sorted(cuts.get(matchId)?.killIds ?? [])) contentChanged({ kind: 'cut', matchId })
      cuts.set(matchId, { killIds: next, music })
      ctx.emit('drafts', 'studio')
      return Promise.resolve()
    },

    getVideo: (ref) => {
      const base = describe(ref)
      if (!base) return Promise.resolve(undefined)
      const video = stateOf(ref)
      const content = contentOf(ref)
      const automatic = ref.kind === 'play' || ref.kind === 'montage'
      // Plays and montages are made as they come in, with the player's look for every video.
      const made = video.made && video.made.content === content ? video.made.settings : automatic ? defaults : undefined
      const job: VideoJob = video.job.state === 'idle' && automatic ? { state: 'ready' } : video.job
      return Promise.resolve({
        ref,
        ...base,
        settings: video.settings ?? defaults,
        everyVideo: video.everyVideo,
        made,
        job: job.state === 'ready' && !made ? { state: 'idle' } : job,
        later: video.later,
      })
    },
    saveVideo: (ref, settings, everyVideo) => {
      const video = stateOf(ref)
      video.settings = settings
      video.everyVideo = everyVideo
      if (everyVideo) defaults = settings
      changed()
      return Promise.resolve()
    },
    makeVideo: (ref) => {
      const content = contentOf(ref)
      if (!content) return Promise.reject(new Error('Nothing to make yet.'))
      const video = stateOf(ref)
      if (video.job.state === 'making') return Promise.resolve({ kind: 'making' })
      // What is in an edit stays as the player made it.
      if (ref.kind === 'edit') pins.set(ref.editId, edit(ref.editId)?.slots.map((slot) => slot.playId) ?? [])
      // A play or a match's montage is made already; a new look for it is free.
      const paid = ref.kind === 'play' || ref.kind === 'montage' ? 'free' : plan.charge(content)
      if (paid === 'limit') return Promise.resolve({ kind: 'limit', nextFree: NEXT_VIDEOS })
      const settings = video.settings ?? defaults
      video.charged = paid === 'charged'
      video.later = false
      video.job = { state: 'making', progress: 0 }
      if (ref.kind === 'mix') video.montageId = montages.remake(mix.playIds, mix.title)
      if (!ctx.paused) {
        const step = Math.max(10, Math.round(ctx.tickMs / 4))
        video.timer = setInterval(() => {
          if (video.job.state !== 'making') return
          const progress = Math.min(1, video.job.progress + 0.125)
          if (progress < 1) {
            video.job = { state: 'making', progress }
          } else {
            clearInterval(video.timer)
            video.timer = undefined
            video.job = { state: 'ready' }
            video.made = { settings, content }
            if (video.montageId) montages.moveOn(video.montageId)
            video.montageId = undefined
          }
          changed()
        }, step)
      }
      ctx.emit('studio', 'plan')
      return Promise.resolve({ kind: 'making' })
    },
    cancelVideo: (ref) => {
      const video = stateOf(ref)
      if (video.job.state !== 'making') return Promise.resolve()
      stop(video)
      if (video.charged) {
        const content = contentOf(ref)
        if (content) plan.state.made.delete(content)
        plan.state.used = Math.max(0, plan.state.used - 1)
        video.charged = false
      }
      ctx.emit('studio', 'plan')
      return Promise.resolve()
    },
    setMakeLater: (ref, later) => {
      stateOf(ref).later = later
      changed()
      return Promise.resolve()
    },
    requestVideoDownload: () => Promise.resolve({ kind: 'sample' }),

    getLoadout: () => Promise.resolve({ groups: SAMPLE_LOADOUT_GROUPS, picks: { ...picks } }),
    setLoadoutSkin: (slotId, skin) => {
      const slot = SAMPLE_LOADOUT_GROUPS.flatMap((group) => group.slots).find((s) => s.id === slotId)
      if (!slot) return Promise.reject(new Error(`No loadout slot ${slotId}.`))
      const rest = Object.fromEntries(Object.entries(picks).filter(([id]) => id !== slotId))
      picks = skin && skin !== slot.options[0] && slot.options.includes(skin) ? { ...rest, [slotId]: skin } : rest
      changed()
      return Promise.resolve()
    },
    resetLoadout: () => {
      picks = {}
      changed()
      return Promise.resolve()
    },
  }
}
