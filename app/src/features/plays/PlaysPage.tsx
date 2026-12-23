import { useId } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { pathTo } from '../../app/features'
import { useSessionState } from '../../app/session'
import { useUpload } from '../../app/upload'
import { providers } from '../../config/providers'
import { useDemos, useLibrary } from '../../data/hooks'
import { count, list } from '../../domain/format'
import { inProgress } from '../../domain/library'
import type { ProviderId } from '../../domain/types'
import { DidNotLoad } from '../../parts/DidNotLoad'
import { DropZone } from '../../parts/DropZone'
import { useFileDrop } from '../../parts/useFileDrop'
import { Icon } from '../../ui/Icon'
import { PageHead } from '../../ui/PageHead'
import { tabPanelProps } from '../../ui/tabPanel'
import { Tabs } from '../../ui/Tabs'
import { usePhone } from '../../ui/useMediaQuery'
import { AllPlays } from './AllPlays'
import { DemoList } from './DemoList'
import { InProgress } from './InProgress'
import styles from './PlaysPage.module.css'

type Tab = 'demos' | 'all'

/** The player's demos and the plays cut from them. A demo dropped anywhere here starts uploading. */
export default function PlaysPage() {
  const { session } = useSessionState()
  const library = useLibrary()
  const demos = useDemos()
  const upload = useUpload()
  const phone = usePhone()
  const panelId = useId()
  const [params, setParams] = useSearchParams()
  const dragging = useFileDrop(upload.upload)

  if (!session) return null

  const matches = library.data?.matches ?? []
  const playTotal = matches.reduce((total, match) => total + match.playIds.length, 0)
  const active = inProgress(demos.data ?? [])
  // Before the first demo is in there is nothing to choose between, only something to do.
  const nothing = library.data !== undefined && matches.length === 0
  const first = nothing && !demos.loading && active.length === 0
  const tab: Tab = !nothing && params.get('tab') === 'all' ? 'all' : 'demos'

  const setTab = (next: Tab) =>
    setParams(
      (current) => {
        const changed = new URLSearchParams(current)
        if (next === 'all') changed.set('tab', 'all')
        else changed.delete('tab')
        return changed
      },
      { replace: true, preventScrollReset: true },
    )

  const demosView = (
    <>
      {(first || !phone) && <DropZone dragging={dragging} first={first ? 'We cut your best rounds into clips and a montage.' : undefined} />}
      {active.length > 0 && <InProgress demos={active} />}
      {library.data && !nothing && <DemoList matches={matches} plays={library.data.plays} player={session.player} />}
    </>
  )

  return (
    <div className="page">
      <PageHead title="My plays" aside={session.linked.length > 0 && <Linked linked={session.linked} />} asideUnder>
        {matches.length > 0 && (
          <p className="num">
            {count(playTotal, 'play', 'plays')} from {count(matches.length, 'demo', 'demos')}
          </p>
        )}
      </PageHead>

      {nothing ? (
        <div className={styles.panel}>{demosView}</div>
      ) : (
        <>
          <Tabs
            label="My plays"
            panelId={panelId}
            value={tab}
            onChange={setTab}
            options={[
              { value: 'demos', label: 'Demos' },
              { value: 'all', label: 'All plays', count: playTotal || undefined },
            ]}
          />
          <div {...tabPanelProps(panelId, tab)} className={styles.panel}>
            {library.error !== undefined && !library.data ? (
              <DidNotLoad what="Your plays" retry={library.retry} />
            ) : tab === 'demos' ? (
              demosView
            ) : (
              library.data && <AllPlays library={library.data} player={session.player} />
            )}
          </div>
        </>
      )}
    </div>
  )
}

/** "Steam and FACEIT linked": the accounts new matches come in from. */
function Linked({ linked }: { linked: readonly ProviderId[] }) {
  const text = `${list(linked.map((id) => providers.find(id)?.name ?? id))} linked`
  const connect = pathTo('connect')
  if (connect) {
    return (
      <Link to={connect} className={styles.linked}>
        <Icon name="link" size={16} />
        {text}
        <Icon name="arrow" size={14} />
      </Link>
    )
  }
  return (
    <p className={styles.linked}>
      <Icon name="link" size={16} />
      {text}
    </p>
  )
}
