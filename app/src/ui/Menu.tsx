import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from 'react'
import { cx } from './cx'
import styles from './Menu.module.css'
import { Sheet } from './Sheet'
import { usePhone } from './useMediaQuery'

/** For deciding which way a menu opens: one row, and the padding and gap around the rows. */
const ITEM_HEIGHT = 44
const MENU_CHROME = 28

export interface MenuItem {
  id: string
  label: string
  /** The quieter second part of the line: "YouTube". */
  detail?: string
  onSelect: () => void
}

export interface MenuTriggerProps {
  ref: RefObject<HTMLButtonElement | null>
  'aria-haspopup': 'menu' | 'dialog'
  'aria-expanded': boolean
  'aria-controls': string | undefined
  onClick: () => void
  onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => void
}

interface MenuProps {
  /** Names the menu for screen readers; on a phone, the sheet's title. */
  label: string
  items: readonly MenuItem[]
  /** The edge of the button the menu lines up with. */
  align?: 'start' | 'end'
  /** The button that opens it. Spread the props onto a Button. */
  trigger: (props: MenuTriggerProps) => ReactNode
}

/** A button's list of choices: a menu under it on a computer, a sheet from the bottom on a phone. */
export function Menu({ label, items, align = 'start', trigger }: MenuProps) {
  const phone = usePhone()
  const [open, setOpen] = useState(false)
  const [upward, setUpward] = useState(false)
  const button = useRef<HTMLButtonElement>(null)
  const wrap = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const menuId = useId()

  const close = useCallback((refocus: boolean) => {
    setOpen(false)
    if (refocus) button.current?.focus()
  }, [])

  // The first choice takes the focus when the menu opens, as in any menu.
  useEffect(() => {
    if (open && !phone) list.current?.querySelector<HTMLButtonElement>('[role="menuitem"]')?.focus()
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

  const choose = (item: MenuItem) => {
    close(!phone)
    item.onSelect()
  }

  const onMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const buttons = Array.from(list.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? [])
    const at = buttons.indexOf(document.activeElement as HTMLButtonElement)
    const go = (index: number) => {
      event.preventDefault()
      buttons[(index + buttons.length) % buttons.length]?.focus()
    }
    if (event.key === 'ArrowDown') go(at + 1)
    else if (event.key === 'ArrowUp') go(at - 1)
    else if (event.key === 'Home') go(0)
    else if (event.key === 'End') go(buttons.length - 1)
    else if (event.key === 'Escape') {
      event.preventDefault()
      close(true)
    } else if (event.key === 'Tab') close(false)
  }

  // A button low on the screen opens its menu upward, so the menu is never cut off.
  const show = () => {
    const rect = button.current?.getBoundingClientRect()
    if (rect) {
      const below = window.innerHeight - rect.bottom
      setUpward(below < items.length * ITEM_HEIGHT + MENU_CHROME && rect.top > below)
    }
    setOpen(true)
  }

  const triggerProps: MenuTriggerProps = {
    ref: button,
    'aria-haspopup': phone ? 'dialog' : 'menu',
    'aria-expanded': open,
    'aria-controls': open && !phone ? menuId : undefined,
    onClick: () => (open ? setOpen(false) : show()),
    onKeyDown: (event) => {
      if (event.key === 'ArrowDown' && !open) {
        event.preventDefault()
        show()
      }
    },
  }

  return (
    <div ref={wrap} className={styles.wrap}>
      {trigger(triggerProps)}
      {phone ? (
        <Sheet open={open} onClose={() => close(false)} title={label}>
          <div className={styles.list}>
            {items.map((item) => (
              <button key={item.id} type="button" className={styles.item} onClick={() => choose(item)}>
                <span>{item.label}</span>
                {item.detail && <span className={styles.detail}>{item.detail}</span>}
              </button>
            ))}
          </div>
        </Sheet>
      ) : (
        open && (
          <div
            ref={list}
            id={menuId}
            role="menu"
            aria-label={label}
            className={cx(styles.menu, styles[align], upward && styles.up)}
            onKeyDown={onMenuKeyDown}
          >
            {items.map((item) => (
              <button key={item.id} type="button" role="menuitem" tabIndex={-1} className={styles.item} onClick={() => choose(item)}>
                <span>{item.label}</span>
                {item.detail && <span className={styles.detail}>{item.detail}</span>}
              </button>
            ))}
          </div>
        )
      )}
    </div>
  )
}
