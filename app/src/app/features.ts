import { lazy, type ComponentType, type LazyExoticComponent } from 'react'
import { createRegistry } from '../config/registry'
import { NewPlaysBadge } from '../features/plays/NewPlaysBadge'
import type { IconName } from '../ui/icons'

/** Who a page is for. Visitors of the wrong kind are sent where they belong. */
export type Audience = 'public' | 'signedIn' | 'signedOut'

/** A place on a page the navigation can jump to. */
export interface PageSection {
  id: string
  label: string
}

export interface FeatureDefinition {
  id: string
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
  page: LazyExoticComponent<ComponentType>
}

/**
 * Every page of the site. Adding a page is one entry here: the routes, the header, the footer
 * and the phone's tab bar all come from this list, so nothing links to a page that does not exist.
 */
export const features = createRegistry<FeatureDefinition>('feature', [
  {
    id: 'home',
    path: '/',
    title: 'Home',
    tabTitle: '',
    audience: 'signedOut',
    signedInPath: '/community',
    sections: [
      { id: 'clips', label: 'Clips' },
      { id: 'fragmovies', label: 'Fragmovies' },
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
])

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

/** A feature's address, or undefined while it does not exist. */
export function pathTo(id: string): string | undefined {
  return features.find(id)?.path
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
