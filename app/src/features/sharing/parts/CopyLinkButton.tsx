import { useEffect, useState } from 'react'
import { Button, type ButtonSize, type ButtonVariant } from '../../../ui/Button'
import { useNotice } from '../../../ui/notice'
import { copyText } from '../copyText'

/** How long "Link copied" stays before the button reads Copy link again. */
const COPIED_MS = 2400

interface CopyLinkButtonProps {
  url: string
  variant?: ButtonVariant
  size?: ButtonSize
  block?: boolean
  /** Show the link icon before the words; once copied, a tick takes its place either way. */
  withIcon?: boolean
  /** Runs once the link is on the clipboard: making the video public, for one. */
  onCopied?: () => void
  className?: string
}

/** Copies a link and says so on the button itself, with a tick. */
export function CopyLinkButton({ url, variant = 'tonal', size, block, withIcon = true, onCopied, className }: CopyLinkButtonProps) {
  const notice = useNotice()
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!copied) return
    const timer = window.setTimeout(() => setCopied(false), COPIED_MS)
    return () => window.clearTimeout(timer)
  }, [copied])

  const copy = () => {
    void copyText(url).then((ok) => {
      if (!ok) {
        notice('The link didn’t copy. Try again.')
        return
      }
      setCopied(true)
      onCopied?.()
    })
  }

  return (
    <Button variant={variant} size={size} block={block} icon={copied ? 'check' : withIcon ? 'link' : undefined} className={className} onClick={copy}>
      <span aria-live="polite">{copied ? 'Link copied' : 'Copy link'}</span>
    </Button>
  )
}
