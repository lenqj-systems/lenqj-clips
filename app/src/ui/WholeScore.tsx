import { Fragment, type ReactNode } from 'react'

/** A title with any score in it kept in one piece: "Inferno 13–7 team montage" may break at a space, never at "13–". */
export function WholeScore({ children }: { children: ReactNode }) {
  if (typeof children !== 'string') return children
  return children.split(/(\d+–\d+)/).map((part, index) =>
    index % 2 ? (
      <span key={index} className="keep">
        {part}
      </span>
    ) : (
      <Fragment key={index}>{part}</Fragment>
    ),
  )
}
