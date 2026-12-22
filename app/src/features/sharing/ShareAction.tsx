import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { useSessionState } from '../../app/session'
import type { SlotProps } from '../../app/slots'
import { Button, IconButton } from '../../ui/Button'
import { Sheet } from '../../ui/Sheet'
import { usePhone } from '../../ui/useMediaQuery'
import { SharePanel } from './parts/SharePanel'
import styles from './ShareAction.module.css'

/** The story's width beside its line: in the panel on a computer, and as a miniature in the phone's sheet. */
const STORY_WIDTH = { panel: 100, sheet: 112 }

/**
 * Share, beside Download under the player's own play or montage in the viewer: a panel above the
 * button on a computer, a sheet from the bottom on a phone.
 */
export default function ShareAction({ item, target }: SlotProps['videoActions']) {
  const { session } = useSessionState()
  const phone = usePhone()
  const [open, setOpen] = useState(false)
  const button = useRef<HTMLButtonElement>(null)
  const wrap = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const panelId = useId()
  const headingId = useId()

  const close = useCallback((refocus: boolean) => {
    setOpen(false)
    if (refocus) button.current?.focus()
  }, [])

  // Moving to another video closes the panel: it belonged to the one before.
  const [shownFor, setShownFor] = useState(item.key)
  if (shownFor !== item.key) {
    setShownFor(item.key)
    setOpen(false)
  }

  // The chosen format takes the focus when the panel opens, or its first button when there is one format.
  useEffect(() => {
    if (!open || phone) return
    const first = (what: string) => panel.current?.querySelector<HTMLElement>(what)
    ;(first('[role="radio"][aria-checked="true"]') ?? first('button'))?.focus()
  }, [open, phone])

  // A press anywhere else closes it.
  useEffect(() => {
    if (!open || phone) return
    const onPointerDown = (event: PointerEvent) => {
      if (!wrap.current?.contains(event.target as Node)) close(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open, phone, close])

  if (!session) return null

  const panelContent = (storyWidth: number, heading?: string) => (
    <SharePanel
      item={item}
      target={target}
      player={session.player}
      storyWidth={storyWidth}
      {...(heading ? { heading, headingId } : {})}
    />
  )

  if (phone)
    return (
      <>
        <IconButton
          ref={button}
          icon="share"
          label="Share"
          aria-haspopup="dialog"
          // The viewer's phone actions share the width; this one keeps its round size.
          style={{ flex: 'none' }}
          onClick={() => setOpen(true)}
        />
        <Sheet open={open} onClose={() => close(false)} title="Share">
          {panelContent(STORY_WIDTH.sheet)}
        </Sheet>
      </>
    )

  // Escape closes the panel and not the viewer; the arrows stay inside the panel instead of changing the video.
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      close(true)
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') event.stopPropagation()
  }

  return (
    <div ref={wrap} className={styles.wrap}>
      <Button
        ref={button}
        icon="share"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => (open ? close(false) : setOpen(true))}
      >
        Share
      </Button>
      {open && (
        <div ref={panel} id={panelId} role="dialog" aria-labelledby={headingId} className={styles.panel} onKeyDown={onKeyDown}>
          {panelContent(STORY_WIDTH.panel, 'Share')}
        </div>
      )}
    </div>
  )
}
