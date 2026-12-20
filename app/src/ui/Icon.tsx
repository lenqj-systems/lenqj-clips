import { ICONS, type IconName } from './icons'

interface IconProps {
  name: IconName
  size?: number
  /** Stroke width on the 20-unit grid. */
  stroke?: number
  className?: string
}

/** A drawn icon. Decorative by default: the control it sits in carries the name. */
export function Icon({ name, size = 18, stroke = 1.8, className }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={stroke}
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
