import { LOGO_J, LOGO_LETTERS, LOGO_RATIO, LOGO_VIEWBOX } from './paths'

interface LogoProps {
  /** Height in pixels; the width follows the wordmark. */
  height?: number
  className?: string
}

/** The LENQJ wordmark: light letters on the dark ground, the J always Logo Red. */
export function Logo({ height = 24, className }: LogoProps) {
  return (
    <svg
      viewBox={LOGO_VIEWBOX}
      width={Math.round(height * LOGO_RATIO * 10) / 10}
      height={height}
      fillRule="evenodd"
      clipRule="evenodd"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      {LOGO_LETTERS.map((d) => (
        <path key={d.slice(0, 24)} d={d} fill="var(--ink)" />
      ))}
      <path d={LOGO_J} fill="var(--logo-red)" />
    </svg>
  )
}
