import type { Picture } from '../domain/types'
import { asset } from './assets'

/**
 * Pictures that belong to the site rather than to a player: the sign-in background.
 * Sample stand-ins today (official Valve screenshots, see public/sample/SOURCES.md);
 * frames from real demos replace them before launch.
 */
export const art = {
  signIn: { src: asset('sample/c04.webp'), focus: '62% 60%' },
} satisfies Record<string, Picture>
