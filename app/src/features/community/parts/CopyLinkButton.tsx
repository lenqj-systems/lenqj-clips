import { useLocation } from 'react-router-dom'
import { Button, type ButtonSize } from '../../../ui/Button'
import { useNotice } from '../../../ui/notice'

interface CopyLinkButtonProps {
  /** The address to copy, from the site's root; this page's by default. */
  path?: string
  size?: ButtonSize
  block?: boolean
}

/** Copies a page's address to share it anywhere; one line at the bottom says it worked. */
export function CopyLinkButton({ path, size = 'sm', block }: CopyLinkButtonProps) {
  const notice = useNotice()
  const { pathname } = useLocation()
  const copy = () => {
    const failed = () => notice('Couldn’t copy the link.')
    const clipboard = typeof navigator === 'undefined' ? undefined : navigator.clipboard
    if (!clipboard) {
      failed()
      return
    }
    clipboard.writeText(`${window.location.origin}${path ?? pathname}`).then(() => notice('Link copied.'), failed)
  }
  return (
    <Button size={size} block={block} icon="link" onClick={copy}>
      Copy link
    </Button>
  )
}
