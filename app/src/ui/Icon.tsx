import { ICONS, type IconName } from './icons'

/** Beside a line of text; in a button or a menu; on its own, in a bar or on a picture. */
const SIZES = { sm: 16, md: 20, lg: 24 } as const

/** As thick on the screen whatever the size, so icons side by side look like one set. */
const LINE = 1.7

/** The grid every icon is drawn on. */
const GRID = 20

export type IconSize = keyof typeof SIZES

interface IconProps {
  name: IconName
  size?: IconSize
  className?: string | undefined
}

/** A drawn icon. Decorative by default: the control it sits in carries the name. */
export function Icon({ name, size = 'md', className }: IconProps) {
  const px = SIZES[size]
  return (
    <svg
      width={px}
      height={px}
      viewBox={`0 0 ${GRID} ${GRID}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={(LINE * GRID) / px}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
      style={{ flex: 'none' }}
      dangerouslySetInnerHTML={{ __html: ICONS[name] }}
    />
  )
}
