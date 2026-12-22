import { mapPicture } from '../../domain/library'
import type { CommunityFeed, Demo, Library, Session, Showcase } from '../../domain/types'
import type { DataAdapter, Topic } from '../adapter'
import { Refused } from '../refused'
import { Topics } from '../topics'
import { notYet, part, sharingArea, socialArea, statsArea, type Line } from './areas'
import { Client } from './client'
import { LiveUpdates } from './liveUpdates'
import { Uploads } from './uploads'
import type { WireLibrary } from './wire'

const EVERYTHING: readonly Topic[] = ['session', 'community', 'library', 'demos', 'stats', 'sharing', 'social']

/** A change the player made comes back from the server a moment later as well: told together, it loads once. */
const GATHER_MS = 50

/** The platform's data from the server next to the site: /api for answers, /media for videos. */
export function createHttpAdapter(): DataAdapter {
  const topics = new Topics()

  // ---------------------------------------------------------------- telling the screens
  const gathered = new Set<Topic>()
  const tell = (...changed: readonly Topic[]) => {
    if (gathered.size === 0) {
      window.setTimeout(() => {
        const now = [...gathered]
        gathered.clear()
        topics.emit(...now)
      }, GATHER_MS)
    }
    for (const topic of changed) gathered.add(topic)
  }

  // ---------------------------------------------------------------- who is signed in
  let session: Session | null = null

  /** The session ended elsewhere: the site finds out here, and once is enough. */
  const signedOut = () => {
    if (!session) return
    session = null
    uploads.cancelAll()
    updates.stop()
    tell('session')
  }

  const client = new Client(signedOut)
  /** For what only a signed-in player has. The server would say the same, one trip later. */
  const own = async <T>(load: () => Promise<T>): Promise<T> => {
    if (!session) throw new Refused('sign-in')
    return load()
  }

  // ---------------------------------------------------------------- demos on their way
  let demos: readonly Demo[] = []
  let onlyProgress = false

  const uploads = new Uploads(client, (what) => {
    if (what === 'list') {
      tell('demos')
      return
    }
    // How far this browser got is known right here: the screens hear it without asking the server again.
    onlyProgress = true
    topics.emit('demos')
    onlyProgress = false
  })

  const updates = new LiveUpdates('/api/events', {
    changed: (changed) => tell(...changed),
    missed: () => {
      uploads.resume()
      tell(...EVERYTHING)
    },
  })

  // ---------------------------------------------------------------- the areas
  const line: Line = {
    client,
    tell,
    async turn(path, on, ...changed) {
      await client.ask(path, { method: 'PUT', body: { on } })
      tell(...changed)
    },
  }
  const sharing = sharingArea(line)

  return {
    subscribe: (topic, listener) => topics.subscribe(topic, listener),

    async getSession() {
      session = await client.get<Session | null>('/api/session')
      if (session) updates.start()
      else updates.stop()
      return session
    },
    signIn(provider, returnTo) {
      window.location.assign(`/auth/${part(provider)}?next=${encodeURIComponent(returnTo)}`)
      // The site is on its way out; the answer is the page that opens next.
      return new Promise(() => {})
    },
    async signOut() {
      await client.ask('/api/session', { method: 'DELETE' })
      session = null
      uploads.cancelAll()
      updates.stop()
      tell(...EVERYTHING)
    },

    getShowcase: () => client.find<Showcase>('/api/showcase'),
    getCommunity: (period) => client.get<CommunityFeed>(`/api/community?period=${period}`),
    setFollowing: (creatorId, following) => line.turn(`/api/creators/${part(creatorId)}/follow`, following, 'community', 'social', 'sharing'),

    getLibrary: () =>
      own(async () => {
        const { matches, plays } = await client.get<WireLibrary>('/api/library')
        const library: Library = {
          matches: matches.map((match) => ({ ...match, picture: match.picture ?? mapPicture(match.gameId, match.mapId) })),
          plays,
        }
        return library
      }),
    async markSeen(matchId) {
      await client.ask(`/api/library/${part(matchId)}/seen`, { method: 'POST' })
      tell('library')
    },
    setMontagePosted: (id, posted) => (posted ? sharing.publish({ kind: 'montage', id }) : sharing.unpublish({ kind: 'montage', id })),
    requestDownload: (target, format) => Promise.resolve({ kind: 'ready', url: `/media/${part(target.id)}/${part(format)}.mp4?download` }),
    async countView(videoId) {
      await client.ask(`/api/videos/${part(videoId)}/view`, { method: 'POST' })
    },

    getDemos: () =>
      own(async () => {
        if (!onlyProgress) demos = await client.get<readonly Demo[]>('/api/demos')
        return uploads.withProgress(demos)
      }),
    uploadDemo: (file) => own(() => uploads.add(file)),
    async cancelDemo(id) {
      uploads.cancel(id)
      await client.ask(`/api/demos/${part(id)}`, { method: 'DELETE' })
      tell('demos')
    },
    async removeDemo(id) {
      uploads.cancel(id)
      await client.ask(`/api/demos/${part(id)}`, { method: 'DELETE' })
      tell('demos')
    },
    async retryDemo(id) {
      await client.ask(`/api/demos/${part(id)}/retry`, { method: 'POST' })
      tell('demos')
    },

    stats: statsArea(line),
    sharing,
    social: socialArea(line),
    team: notYet('team'),
    studio: notYet('studio'),
    plan: notYet('plan'),
    connections: notYet('connections'),
  }
}
