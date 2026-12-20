import { asset } from '../../config/assets'
import type { ClipKind, DemoStatus, MatchStats, Picture, Score } from '../../domain/types'

/** A sample picture from public/sample. */
export function pic(name: string, focus = '50% 50%', zoom?: number): Picture {
  return zoom === undefined ? { src: asset(`sample/${name}.webp`), focus } : { src: asset(`sample/${name}.webp`), focus, zoom }
}

export interface SeedMatch {
  id: string
  mapId: string
  sourceId: string
  playedOn: string
  score: Score
  stats: MatchStats
  playIds: readonly string[]
  montageSec?: number
  montagePicture?: Picture
  picture?: Picture
  uploadedBy?: string
  isNew: boolean
}

export interface SeedPlay {
  id: string
  matchId: string
  tag: string
  kinds: readonly string[]
  title: string
  round: number
  weapon: string
  kills: number
  durationSec: number
  picture: Picture
  best: boolean
}

export interface SeedCreator {
  id: string
  name: string
  avatar?: Picture
  followers: number
  focus?: string
}

export interface SeedClip {
  id: string
  kind: ClipKind
  title: string
  creatorId: string
  mapId?: string
  views: number
  rep: number
  durationSec: number
  picture: Picture
  postedMinutesAgo: number
}

export interface SeedDemo {
  id: string
  fileName: string
  sizeBytes: number
  addedMinutesAgo: number
  match?: { gameId: string; mapId: string; sourceId: string; score: Score }
  status: DemoStatus
}
