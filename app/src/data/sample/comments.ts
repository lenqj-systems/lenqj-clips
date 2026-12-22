import type { Comment } from '../../domain/social'
import type { Creator, Player } from '../../domain/types'
import { SAMPLE_COMMENTS } from './commentsSeed'

/** The comments under the sample's videos: one thread per video, whichever page shows it. */
export interface SampleComments {
  /** Newest first. */
  under(videoId: string): Comment[]
  /** Says something as the sample player. */
  add(videoId: string, text: string): Comment
}

interface Setup {
  player: Player
  creator: (id: string) => Creator | undefined
  minutesAgo: (minutes: number) => string
}

export function createSampleComments({ player, creator, minutesAgo }: Setup): SampleComments {
  const said = new Map<string, Comment[]>()
  let count = 0

  const author = ({ id, name, avatar }: Player): Comment['author'] => ({ id, name, ...(avatar ? { avatar } : {}) })

  return {
    under(videoId) {
      const seeded = (SAMPLE_COMMENTS[videoId] ?? []).flatMap((seed, index): Comment[] => {
        const by = creator(seed.by)
        return by ? [{ id: `${videoId}-c${index}`, author: author(by), text: seed.text, postedAt: minutesAgo(seed.minutesAgo) }] : []
      })
      return [...(said.get(videoId) ?? []), ...seeded]
    },

    add(videoId, text) {
      count += 1
      const comment: Comment = { id: `${videoId}-mine-${count}`, author: author(player), text, postedAt: new Date().toISOString() }
      said.set(videoId, [comment, ...(said.get(videoId) ?? [])])
      return comment
    },
  }
}
