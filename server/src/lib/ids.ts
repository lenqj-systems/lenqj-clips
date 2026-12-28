import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'

const LETTERS = '0123456789abcdefghijklmnopqrstuvwxyz'
// The largest multiple of 36 a byte can hold: dropping the rest keeps every letter as likely.
const EVEN = 252

/** A random id that is safe in an address: 12 letters and digits, 62 bits. */
export function newId(length = 12): string {
  let id = ''
  while (id.length < length) {
    for (const byte of randomBytes(length)) {
      if (byte < EVEN && id.length < length) id += LETTERS[byte % LETTERS.length]
    }
  }
  return id
}

/** Whether a name could be one of ours. A file called anything else is somebody else's. */
export function isId(name: string): boolean {
  return /^[0-9a-z]{12}$/.test(name)
}

/** A secret for a cookie or a token. */
export function newSecret(): string {
  return randomBytes(32).toString('base64url')
}

export function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex')
}

/** A name for something that must not go by its own: the same every time, and nothing can be read from it. */
export function aliasOf(...parts: readonly string[]): string {
  return sha256(parts.join('\n')).slice(0, 12)
}

/** Compares two secrets without giving away, by how long it takes, how much of them matches. */
export function sameSecret(a: string, b: string): boolean {
  return timingSafeEqual(Buffer.from(sha256(a)), Buffer.from(sha256(b)))
}
