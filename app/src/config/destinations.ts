import { createRegistry } from './registry'

export interface DestinationDefinition {
  id: string
  /** The button that posts there. */
  post: string
  /** The same button once posted. */
  posted: string
  /** The line under the buttons before and after. */
  before: string
  after: string
}

/**
 * Where a finished video can go. The community is built in; TikTok, YouTube and the rest
 * register here once auto-posting exists.
 */
export const destinations = createRegistry<DestinationDefinition>('destination', [
  {
    id: 'community',
    post: 'Post to community',
    posted: 'Posted',
    before: 'Private until you post.',
    after: 'Posted to the community.',
  },
])
