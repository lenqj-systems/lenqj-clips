import type { ReactNode } from 'react'
import { PageHead } from '../../../ui/PageHead'
import { useDrafts, useEdits } from '../hooks'
import { FreeCounter } from './FreeCounter'
import parts from './parts.module.css'
import { StudioNav } from './StudioNav'

interface StudioFrameProps {
  /** What the section on screen is for, in a line. */
  intro: string
  children: ReactNode
}

/** Studio's head, the videos left this month and its sections, around one of them. */
export function StudioFrame({ intro, children }: StudioFrameProps) {
  const edits = useEdits()
  const drafts = useDrafts()
  return (
    <div className="page">
      <PageHead title="Studio" aside={<FreeCounter />} asideUnder />
      <StudioNav counts={{ edits: edits.data?.length, montage: drafts.data?.mix.playIds.length || undefined }} />
      <p className={parts.intro}>{intro}</p>
      {children}
    </div>
  )
}
