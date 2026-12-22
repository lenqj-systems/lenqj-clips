import { useEffect, useState } from 'react'
import { useHref, useLocation } from 'react-router-dom'
import { Button, type ButtonSize, type ButtonVariant } from './Button'
import { copyText } from './copyText'
import { useNotice } from './notice'

/** How long "Link copied" stays before the button reads Copy link again. */
const COPIED_MS = 2400

export interface CopyLinkButtonProps {
  /** The address to copy: a full URL, or a path from the site's root. This page's by default. */
  url?: string
  /** Whose or which link, for screen readers: "mihu’s link" reads "Copy mihu’s link". */
  what?: string
  /** What the button says before it is pressed. */
  label?: string
  /**
   * Whether it went out, when a list keeps track of which links the player sent: the button then
   * says "Link copied" for as long as this is true. Left out, it says so for a moment.
   */
  copied?: boolean
  /** Runs once the link is on the clipboard: posting the video, marking an invite sent. */
  onCopied?: () => void
  variant?: ButtonVariant
  size?: ButtonSize
  block?: boolean
  /** Show the link icon before the words; once copied, a tick takes its place either way. */
  withIcon?: boolean
  className?: string
}

/** Copies a link and says so on the button itself, with a tick. The one copy button of the site. */
export function CopyLinkButton({
  url,
  what,
  label = 'Copy link',
  copied: sent,
  onCopied,
  variant,
  size = 'sm',
  block,
  withIcon = true,
  className,
}: CopyLinkButtonProps) {
  const notice = useNotice()
  const { pathname } = useLocation()
  const address = url ?? pathname
  const full = /^[a-z][a-z\d+.-]*:/i.test(address)
  const href = useHref(full ? '/' : address)
  const [flash, setFlash] = useState(false)
  const copied = sent ?? flash

  useEffect(() => {
    if (!flash) return
    const timer = window.setTimeout(() => setFlash(false), COPIED_MS)
    return () => window.clearTimeout(timer)
  }, [flash])

  const copy = () => {
    void copyText(full ? address : new URL(href, window.location.origin).href).then((ok) => {
      if (!ok) {
        notice('The link didn’t copy. Try again.')
        return
      }
      if (sent === undefined) setFlash(true)
      onCopied?.()
    })
  }

  return (
    <Button
      variant={variant}
      size={size}
      block={block}
      icon={copied ? 'check' : withIcon ? 'link' : undefined}
      className={className}
      onClick={copy}
      aria-label={what ? (copied ? `${what} copied` : `Copy ${what}`) : undefined}
    >
      <span aria-live="polite">{copied ? 'Link copied' : label}</span>
    </Button>
  )
}
