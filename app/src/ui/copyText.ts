/**
 * Puts text on the clipboard. Called straight from a press, before anything is awaited, so the
 * browser allows it; falls back to the old way where the clipboard API is missing or refused.
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const field = document.createElement('textarea')
    field.value = text
    field.setAttribute('readonly', '')
    field.style.position = 'fixed'
    field.style.opacity = '0'
    document.body.append(field)
    field.select()
    const copied = copyWithCommand()
    field.remove()
    return copied
  }
}

function copyWithCommand(): boolean {
  try {
    return document.execCommand('copy')
  } catch {
    return false
  }
}
