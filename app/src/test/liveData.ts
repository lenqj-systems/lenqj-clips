import type { WireLibrary } from '../data/http/wire'
import type { CommunityFeed, Play, Session } from '../domain/types'
import { PretendServer } from './pretendServer'

// What the server says of a player with one demo, for tests of the live site.

export const PLAYER: Session = { player: { id: 'lenqj', name: 'lenqj' }, linked: [] }
export const EMPTY_FEED: CommunityFeed = { trending: [], fragmovies: [], fresh: [], creators: [] }
export const EMPTY_LIBRARY: WireLibrary = { matches: [], plays: {} }

export const video = (id: string) => ({ wide: `/media/${id}/wide.mp4`, tall: `/media/${id}/tall.mp4` })
export const picture = (id: string) => ({ src: `/media/${id}/poster.jpg` })

export const ACE: Play = {
  id: 'v-ace',
  matchId: 'match-1',
  gameId: 'cs2',
  mapId: 'inferno',
  tag: 'Ace',
  kinds: ['ace'],
  title: 'AK-47 ace',
  round: 12,
  weapon: 'AK-47',
  kills: 5,
  durationSec: 21,
  picture: picture('v-ace'),
  video: video('v-ace'),
  best: true,
}
export const LIBRARY: WireLibrary = {
  matches: [
    {
      id: 'match-1',
      gameId: 'cs2',
      mapId: 'inferno',
      sourceId: 'premier',
      playedOn: '2026-12-20T19:30:00.000Z',
      score: { us: 13, them: 7 },
      stats: { kills: 24, deaths: 12 },
      playIds: ['v-ace'],
      montage: { id: 'v-montage', matchId: 'match-1', durationSec: 35, playIds: ['v-ace'], posted: false, picture: picture('v-montage'), video: video('v-montage') },
      isNew: true,
      picture: picture('v-ace'),
    },
  ],
  plays: { 'v-ace': ACE },
}

/** A server with nothing on it but who is signed in, and whatever else the test gives it. */
export function serverFor(session: Session | null, routes: Readonly<Record<string, unknown>> = {}) {
  return new PretendServer({
    'GET /api/session': session,
    'GET /api/community': EMPTY_FEED,
    'GET /api/library': EMPTY_LIBRARY,
    'GET /api/demos': [],
    ...routes,
  })
}
