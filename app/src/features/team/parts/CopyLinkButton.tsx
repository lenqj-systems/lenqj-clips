import { Button, type ButtonSize } from '../../../ui/Button'

interface CopyLinkButtonProps {
  copied: boolean
  onCopy: () => void
  /** Whose link, for screen readers: "mihu’s link". */
  what: string
  /** What the button says before it is pressed: "Copy link", "Copy mihu’s link". */
  label?: string
  size?: ButtonSize
  block?: boolean
  className?: string
}

/** Copies a link; then says so. */
export function CopyLinkButton({ copied, onCopy, what, label = 'Copy link', size = 'sm', block, className }: CopyLinkButtonProps) {
  return (
    <Button
      icon={copied ? 'check' : 'link'}
      size={size}
      block={block}
      className={className}
      onClick={onCopy}
      aria-label={copied ? `${what} copied` : `Copy ${what}`}
    >
      <span role="status">{copied ? 'Link copied' : label}</span>
    </Button>
  )
}
