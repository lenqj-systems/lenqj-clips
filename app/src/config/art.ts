import type { Picture } from '../domain/types'
import { asset } from './assets'

/** Pictures that belong to the site rather than to a player. */
export const art = {
  /**
   * The sign-in background. A sample stand-in (an official Valve screenshot, see public/sample/SOURCES.md);
   * a frame from a real demo replaces it before launch.
   */
  signIn: { src: asset('sample/c04.webp'), focus: '62% 60%' },
  /** Where there is no picture to show: a match without plays, on a map we have none of. */
  blank: { src: asset('no-picture.svg') },
} satisfies Record<string, Picture>
