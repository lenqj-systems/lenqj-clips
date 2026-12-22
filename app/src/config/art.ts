import type { Picture } from '../domain/types'
import { asset } from './assets'

/**
 * Pictures that belong to the site rather than to a player. The two game frames are sample stand-ins
 * (official Valve screenshots, see public/sample/SOURCES.md); frames from real demos replace them before
 * launch.
 */
export const art = {
  /** The homepage, until a player's posted demo can stand there. */
  home: { src: asset('sample/x08.webp'), focus: '71% 60%', zoom: 1.15 },
  /** Behind the sign-in. */
  signIn: { src: asset('sample/c04.webp'), focus: '62% 60%' },
  /** Where there is no picture to show: a match without plays, on a map we have none of. */
  blank: { src: asset('no-picture.svg') },
} satisfies Record<string, Picture>
