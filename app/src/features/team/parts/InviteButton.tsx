import { useEffect, useId, useRef, useState } from 'react'
import { pathTo } from '../../../app/features'
import { Button } from '../../../ui/Button'
import { Sheet } from '../../../ui/Sheet'
import { usePhone } from '../../../ui/useMediaQuery'
import { usePublicAddress } from '../../../ui/usePublicAddress'
import { useCopiedLinks } from '../hooks'
import { CopyLinkButton } from '../../../ui/CopyLinkButton'
import styles from './head.module.css'

/** "+ Invite": the team's own link, to copy. A panel under the button on a computer, a sheet on a phone. */
export function InviteButton({ code }: { code: string }) {
  const phone = usePhone()
  const [open, setOpen] = useState(false)
  const button = useRef<HTMLButtonElement>(null)
  const wrap = useRef<HTMLDivElement>(null)
  const panelId = useId()
  const titleId = useId()
  const path = pathTo('team-join', { code }) ?? '/'

  // A press anywhere else, or Escape, closes the panel.
  useEffect(() => {
    if (!open || phone) return
    const onPointer = (event: PointerEvent) => {
      if (!wrap.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setOpen(false)
      button.current?.focus()
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open, phone])

  return (
    <div ref={wrap} className={styles.invite}>
      <Button
        ref={button}
        icon={phone ? undefined : 'plus'}
        size={phone ? 'sm' : 'md'}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open && !phone ? panelId : undefined}
        onClick={() => setOpen((was) => !was)}
      >
        Invite
      </Button>
      {phone ? (
        <Sheet open={open} onClose={() => setOpen(false)} title="Invite a player">
          <InviteLink path={path} />
        </Sheet>
      ) : (
        open && (
          <div id={panelId} role="dialog" aria-labelledby={titleId} className={styles.invitePanel}>
            <h2 id={titleId} className="t-title-sm">
              Invite a player
            </h2>
            <InviteLink path={path} />
          </div>
        )
      )}
    </div>
  )
}

function InviteLink({ path }: { path: string }) {
  const { markCopied, isCopied } = useCopiedLinks()
  const address = usePublicAddress(path)
  return (
    <div className={styles.inviteBody}>
      <p className={`${styles.url} num`}>{address?.label}</p>
      <CopyLinkButton size="md" block copied={isCopied('team')} url={path} onCopied={() => markCopied('team')} what="the team’s link" />
    </div>
  )
}
