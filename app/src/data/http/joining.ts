const KEY = 'lenqj.joining'

/**
 * The invite a visitor said yes to before they left to sign in. It stays in this tab and counts once, when the
 * invite opens again. It is never part of an address: nobody joins a team by opening a link.
 */
export const joining = {
  sayYes(code: string): void {
    try {
      window.sessionStorage.setItem(KEY, code)
    } catch {
      // Without storage they are asked once more, signed in.
    }
  },

  /** Whether they said yes to this one. Asked again, it no longer counts. */
  saidYes(code: string): boolean {
    try {
      if (window.sessionStorage.getItem(KEY) !== code) return false
      window.sessionStorage.removeItem(KEY)
      return true
    } catch {
      return false
    }
  },
}
