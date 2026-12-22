import { createRegistry } from './registry'

/** What it takes to post on another site: an account the player links once. */
export interface PlatformDefinition {
  link: string
  unlink: string
  /** The line under its name while it is not linked. */
  idle: string
  /** The Post to row's line while a video uploads, and once it is up. */
  uploading: string
  live: string
}

export interface DestinationDefinition {
  id: string
  /** Its name: "YouTube". */
  name: string
  /** The button that posts there. */
  post: string
  /** The same button where there is little room, such as beside Download on a phone. */
  postShort?: string
  /** The same button once posted. */
  posted: string
  /** The line under the buttons before and after. */
  before: string
  after: string
  /** Set for another site; the community is built in and needs no account. */
  platform?: PlatformDefinition
}

/**
 * Where a finished video can go: the community, built in, and the sites a player links an account
 * on to post there. A new site is one entry here; Sharing and the share panel list them in this order.
 */
export const destinations = createRegistry<DestinationDefinition>('destination', [
  {
    id: 'community',
    name: 'Community',
    post: 'Post to community',
    postShort: 'Post',
    posted: 'Posted',
    before: 'Private until you post.',
    after: 'Posted to the community.',
  },
  {
    id: 'youtube',
    name: 'YouTube',
    post: 'Post',
    posted: 'Posted',
    before: 'Private until you post.',
    after: 'Posted to YouTube.',
    platform: {
      link: 'Link YouTube',
      unlink: 'Unlink YouTube',
      idle: 'Your plays, posted when they’re ready.',
      uploading: 'Uploading',
      live: 'Live on your channel',
    },
  },
  {
    id: 'tiktok',
    name: 'TikTok',
    post: 'Post',
    posted: 'Posted',
    before: 'Private until you post.',
    after: 'Posted to TikTok.',
    platform: {
      link: 'Link TikTok',
      unlink: 'Unlink TikTok',
      idle: 'Your plays, posted when they’re ready.',
      uploading: 'Uploading',
      live: 'Live on your profile',
    },
  },
  {
    id: 'instagram',
    name: 'Instagram',
    post: 'Post',
    posted: 'Posted',
    before: 'Private until you post.',
    after: 'Posted to Instagram.',
    platform: {
      link: 'Link Instagram',
      unlink: 'Unlink Instagram',
      idle: 'Your plays, posted when they’re ready.',
      uploading: 'Uploading',
      live: 'Live on your profile',
    },
  },
])

/** The sites a player can link to post on, in order. */
export function platforms(): (DestinationDefinition & { platform: PlatformDefinition })[] {
  return destinations.list().flatMap((destination) => (destination.platform ? [{ ...destination, platform: destination.platform }] : []))
}

/** What can go to a linked site on its own, one switch each. */
export interface AutoPostDefinition {
  id: string
  label: string
}

export const autoPosts = createRegistry<AutoPostDefinition>('automatic post', [
  { id: 'best', label: 'Best play from each demo' },
  { id: 'montage', label: 'Montage from each demo' },
])
