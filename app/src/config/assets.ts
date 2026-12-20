/** A file under public/, addressed from wherever the app is served. */
export function asset(path: string): string {
  return import.meta.env.BASE_URL + path.replace(/^\//, '')
}
