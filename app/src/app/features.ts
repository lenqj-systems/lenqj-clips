import { lazy, type ComponentType, type LazyExoticComponent } from 'react'
import { generatePath } from 'react-router-dom'
import { createRegistry } from '../config/registry'
import { longVideos, offered, type Part } from '../config/site'
import type { Player } from '../domain/types'
import { NewPlaysBadge } from '../features/plays/NewPlaysBadge'
import { InvitesBadge } from '../features/team/InvitesBadge'
import type { IconName } from '../ui/icons'
import type { FeatureSlots } from './slots'

/** Who a page is for. Visitors of the wrong kind are sent where they belong. */
export type Audience = 'public' | 'signedIn' | 'signedOut'

/** A place on a page the navigation can jump to. */
export interface PageSection {
  id: string
  label: string
}

export interface FeatureDefinition {
  id: string
  /** The part of the platform it belongs to: a build without that part has no such page (config/site.ts). */
  part?: Part
  /** Its address, from the site's root. */
  path: string
  /** Its name in the navigation and the browser tab. */
  title: string
  /** The browser tab's title when it differs; '' shows the site's name alone. */
  tabTitle?: string
  audience: Audience
  /** Linked from the header (and the phone's tab bar, with the icon), in this order. */
  nav?: { order: number; icon: IconName }
  /** A count next to its name in the navigation. */
  Badge?: ComponentType<{ className?: string }>
  /** Places on the page the navigation can jump to. */
  sections?: readonly PageSection[]
  /** Where a signed-in player goes instead of a page for visitors. */
  signedInPath?: string
  /**
   * The navigation entry this page sits under when its address does not say so: Linked accounts
   * under My plays, a clip's page under Community. That entry shows as the current one.
   */
  under?: string
  /** Listed in the account menu, in this order; `params` fills the address from the player. */
  account?: { order: number; label: string; params?: (player: Player) => Record<string, string> }
  /** Parts this area adds to shared screens (slots.ts). */
  slots?: FeatureSlots
  page: LazyExoticComponent<ComponentType>
}

/**
 * Every page of the site. Adding a page is one entry here: the routes, the header, the footer
 * and the phone's tab bar all come from this list, so nothing links to a page that does not exist.
 */
const PAGES: readonly FeatureDefinition[] = [
  {
    id: 'home',
    path: '/',
    title: 'Home',
    tabTitle: '',
    audience: 'signedOut',
    signedInPath: '/community',
    sections: [
      { id: 'clips', label: 'Clips' },
      { id: 'videos', label: longVideos },
      { id: 'creators', label: 'Creators' },
    ],
    page: lazy(() => import('../features/home/HomePage')),
  },
  {
    id: 'sign-in',
    path: '/sign-in',
    title: 'Sign in',
    audience: 'signedOut',
    page: lazy(() => import('../features/sign-in/SignInPage')),
  },
  {
    id: 'sign-out',
    path: '/sign-out',
    title: 'Sign out',
    audience: 'public',
    page: lazy(() => import('../features/sign-out/SignOutPage')),
  },
  {
    id: 'community',
    path: '/community',
    title: 'Community',
    audience: 'public',
    nav: { order: 1, icon: 'people' },
    slots: { clipActions: lazy(() => import('../features/community/ClipActions')) },
    page: lazy(() => import('../features/community/CommunityPage')),
  },
  {
    id: 'plays',
    path: '/plays',
    title: 'My plays',
    audience: 'signedIn',
    nav: { order: 2, icon: 'clips' },
    Badge: NewPlaysBadge,
    page: lazy(() => import('../features/plays/PlaysPage')),
  },

  // Stats
  {
    id: 'stats',
    path: '/stats',
    title: 'Stats',
    audience: 'signedIn',
    nav: { order: 3, icon: 'bars' },
    page: lazy(() => import('../features/stats/StatsPage')),
  },
  { id: 'stats-positions', part: 'positions', path: '/stats/positions', title: 'Positions', audience: 'signedIn', page: lazy(() => import('../features/stats/StatsPositionsPage')) },
  { id: 'stats-friends', part: 'friends', path: '/stats/friends', title: 'Friends', audience: 'signedIn', page: lazy(() => import('../features/stats/StatsFriendsPage')) },
  { id: 'stats-aim', part: 'aim', path: '/stats/aim', title: 'Aim', audience: 'signedIn', page: lazy(() => import('../features/stats/StatsAimPage')) },
  { id: 'stats-match', path: '/stats/matches/:matchId', title: 'Match', audience: 'signedIn', page: lazy(() => import('../features/stats/StatsMatchPage')) },

  // Teammates' plays, and the team they make
  {
    id: 'claim',
    part: 'teammates',
    path: '/claim/:code',
    title: 'Your plays',
    audience: 'public',
    slots: {
      matchSection: lazy(() => import('../features/team/TeamSection')),
      watchActions: lazy(() => import('../features/team/MateWatchActions')),
    },
    page: lazy(() => import('../features/team/ClaimPage')),
  },
  {
    id: 'team',
    part: 'team',
    path: '/team',
    title: 'Team',
    audience: 'signedIn',
    nav: { order: 4, icon: 'flag' },
    Badge: InvitesBadge,
    slots: { watchActions: lazy(() => import('../features/team/TeamWatchActions')) },
    page: lazy(() => import('../features/team/TeamPage')),
  },
  { id: 'team-stats', part: 'team', path: '/team/stats', title: 'Team stats', audience: 'signedIn', page: lazy(() => import('../features/team/TeamStatsPage')) },
  { id: 'team-match', part: 'team', path: '/team/matches/:matchId', title: 'Team match', audience: 'signedIn', page: lazy(() => import('../features/team/TeamMatchPage')) },
  { id: 'team-new', part: 'team', path: '/team/new', title: 'Make a team', audience: 'signedIn', page: lazy(() => import('../features/team/TeamNewPage')) },
  { id: 'team-join', part: 'team', path: '/team/join/:code', title: 'Join a team', audience: 'public', page: lazy(() => import('../features/team/TeamJoinPage')) },

  // Studio and Premium
  {
    id: 'studio',
    part: 'studio',
    path: '/studio',
    title: 'Studio',
    audience: 'signedIn',
    nav: { order: 5, icon: 'cut' },
    page: lazy(() => import('../features/studio/StudioPage')),
  },
  { id: 'studio-montage', part: 'studio', path: '/studio/montage', title: 'New montage', audience: 'signedIn', page: lazy(() => import('../features/studio/StudioMontagePage')) },
  { id: 'studio-montages', part: 'studio', path: '/studio/montages', title: 'Your montages', audience: 'signedIn', page: lazy(() => import('../features/studio/StudioMontagesPage')) },
  { id: 'studio-edit', part: 'edits', path: '/studio/edits/:editId', title: 'Edit', audience: 'signedIn', page: lazy(() => import('../features/studio/StudioEditPage')) },
  { id: 'studio-match', part: 'kills', path: '/studio/matches/:matchId', title: 'Pick kills', audience: 'signedIn', page: lazy(() => import('../features/studio/StudioMatchPage')) },
  {
    id: 'studio-setup',
    part: 'looks',
    path: '/studio/setup',
    title: 'Set up the video',
    audience: 'signedIn',
    slots: { videoActions: lazy(() => import('../features/studio/EditVideoAction')) },
    page: lazy(() => import('../features/studio/StudioSetupPage')),
  },
  { id: 'studio-advanced', part: 'looks', path: '/studio/setup/advanced', title: 'Camera, sound and skins', audience: 'signedIn', page: lazy(() => import('../features/studio/StudioAdvancedPage')) },
  { id: 'studio-loadout', part: 'loadout', path: '/studio/loadout', title: 'Loadout', audience: 'signedIn', page: lazy(() => import('../features/studio/StudioLoadoutPage')) },
  { id: 'premium', part: 'premium', path: '/premium', title: 'Premium', audience: 'public', page: lazy(() => import('../features/premium/PremiumPage')) },
  {
    id: 'plan',
    part: 'premium',
    path: '/settings/plan',
    title: 'Your plan',
    audience: 'signedIn',
    account: { order: 4, label: 'Your plan' },
    page: lazy(() => import('../features/premium/PlanPage')),
  },

  // Matches coming in, and videos leaving the platform
  {
    id: 'connect',
    part: 'connect',
    under: 'plays',
    path: '/connect',
    title: 'Link your matches',
    audience: 'signedIn',
    account: { order: 2, label: 'Linked accounts' },
    page: lazy(() => import('../features/connect/ConnectPage')),
  },
  {
    id: 'sharing',
    path: '/settings/sharing',
    title: 'Sharing',
    audience: 'signedIn',
    account: { order: 3, label: 'Sharing' },
    slots: { videoActions: lazy(() => import('../features/sharing/ShareAction')) },
    page: lazy(() => import('../features/sharing/SharingPage')),
  },
  { id: 'play-public', path: '/p/:playId', title: 'Play', audience: 'public', page: lazy(() => import('../features/sharing/PublicPlayPage')) },

  // The community beyond the feed, and players' public pages
  { id: 'community-top', path: '/community/top', title: 'Top of the week', audience: 'public', page: lazy(() => import('../features/community/CommunityTopPage')) },
  { id: 'community-challenge', part: 'challenge', path: '/community/challenge', title: 'Challenge', audience: 'public', page: lazy(() => import('../features/community/CommunityChallengePage')) },
  { id: 'clip', path: '/clips/:clipId', title: 'Clip', audience: 'public', under: 'community', page: lazy(() => import('../features/community/ClipPage')) },
  { id: 'creator', path: '/creators/:creatorId', title: 'Creator', audience: 'public', under: 'community', page: lazy(() => import('../features/community/CreatorPage')) },
  {
    // A player's public page sits at the root, as in "/frostbyte"; any fixed address wins over it.
    id: 'profile',
    path: '/:handle',
    title: 'Profile',
    audience: 'public',
    account: { order: 1, label: 'Your page', params: (player) => ({ handle: player.id }) },
    page: lazy(() => import('../features/profile/ProfilePage')),
  },
]

/** The pages this build of the site has. */
export const features = createRegistry(
  'feature',
  PAGES.filter((page) => offered(page.part)),
)

export function visibleTo(audience: Audience, signedIn: boolean): boolean {
  return audience === 'public' || (audience === 'signedIn') === signedIn
}

/** The pages the navigation links to, for a signed-in player or a visitor. */
export function navFor(signedIn: boolean): FeatureDefinition[] {
  return features
    .list()
    .flatMap((feature) => (feature.nav && visibleTo(feature.audience, signedIn) ? [{ feature, order: feature.nav.order }] : []))
    .sort((a, b) => a.order - b.order)
    .map(({ feature }) => feature)
}

/**
 * A feature's address, or undefined while it does not exist. An address with parts to fill
 * ("/stats/matches/:matchId") needs `params`.
 */
export function pathTo(id: string, params?: Record<string, string>): string | undefined {
  const path = features.find(id)?.path
  return path && params ? generatePath(path, params) : path
}

/** The sign-in page, and the page it opens once the player is signed in. */
export function signInPath(next?: string): string {
  const path = pathTo('sign-in') ?? '/'
  return next ? `${path}?next=${encodeURIComponent(next)}` : path
}

/** The account menu's pages for this player, in order. */
export function accountLinks(player: Player): { id: string; label: string; to: string }[] {
  return features
    .list()
    .flatMap((feature) => (feature.account ? [{ feature, account: feature.account }] : []))
    .sort((a, b) => a.account.order - b.account.order)
    .flatMap(({ feature, account }) => {
      const to = pathTo(feature.id, account.params?.(player))
      return to ? [{ id: feature.id, label: account.label, to }] : []
    })
}

/** Where the logo takes a signed-in player: the first page in their navigation. */
export function signedInHome(): string {
  return navFor(true)[0]?.path ?? '/'
}

/** The jumps on the homepage a visitor's header and footer offer: Clips, Fragmovies, Creators. */
export function visitorLinks(): { to: string; label: string }[] {
  const home = features.find('home')
  return (home?.sections ?? []).map((section) => ({ to: `${home?.path ?? '/'}#${section.id}`, label: section.label }))
}

/**
 * Only an address on this site is a place to return to after signing in. The address is read the
 * way a browser reads it, so "//host", "/\host" and tabs or line breaks hidden in it cannot lead away.
 */
export function safeReturn(next: string | null): string | undefined {
  if (!next?.startsWith('/')) return undefined
  const site = 'https://site.invalid'
  try {
    const url = new URL(next, site)
    return url.origin === site ? `${url.pathname}${url.search}${url.hash}` : undefined
  } catch {
    return undefined
  }
}
