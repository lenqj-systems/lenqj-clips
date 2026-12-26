import type { ReactNode } from 'react'
import { offered } from '../../../config/site'
import { PageHead } from '../../../ui/PageHead'
import { useEdits, useMontages } from '../hooks'
import { FreeCounter } from './FreeCounter'
import parts from './parts.module.css'
import { StudioNav } from './StudioNav'

interface StudioFrameProps {
  /** What the section on screen is for, in a line. */
  intro?: string | undefined
  children: ReactNode
}

/** Studio's head, the videos left this month and its sections, around one of them. */
export function StudioFrame({ intro, children }: StudioFrameProps) {
  const edits = useEdits()
  const montages = useMontages()
  return (
    <div className="page">
      <PageHead title="Studio" aside={offered('premium') && <FreeCounter />} asideUnder />
      <StudioNav edits={edits.data?.length} montages={montages.data?.length} />
      {intro && <p className={parts.intro}>{intro}</p>}
      {children}
    </div>
  )
}
