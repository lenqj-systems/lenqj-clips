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
import { Button } from '../../ui/Button'
import { Icon } from '../../ui/Icon'
import { tabPanelProps } from '../../ui/tabPanel'
import { Tabs } from '../../ui/Tabs'
import { usePhone } from '../../ui/useMediaQuery'
import { AllPlays } from './AllPlays'
import { DemoList } from './DemoList'
import { DropZone } from './DropZone'
import { InProgress } from './InProgress'
import styles from './PlaysPage.module.css'
import { useFileDrop } from './useFileDrop'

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
  const tab: Tab = params.get('tab') === 'all' ? 'all' : 'demos'

  if (!session) return null

  const matches = library.data?.matches ?? []
  const playTotal = matches.reduce((total, match) => total + match.playIds.length, 0)
  const active = inProgress(demos.data ?? [])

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

  return (
    <div className="page">
      <header className={styles.head}>
        <div className={styles.titles}>
          <h1 className="t-headline">My plays</h1>
          {matches.length > 0 && (
            <p className="soft num">
              {count(playTotal, 'play', 'plays')} from {count(matches.length, 'demo', 'demos')}
            </p>
          )}
        </div>
        <Linked linked={session.linked} />
      </header>

      <Tabs
        label="My plays"
        panelId={panelId}
        value={tab}
        onChange={setTab}
        options={[
          { value: 'demos', label: 'Demos' },
          { value: 'all', label: 'All plays', count: playTotal || undefined },
        ]}
        className={styles.tabs}
      />

      <div {...tabPanelProps(panelId, tab)} className={styles.panel}>
        {library.error !== undefined && !library.data ? (
          <DidNotLoad what="Your plays" retry={library.retry} />
        ) : tab === 'demos' ? (
          <>
            {!phone && <DropZone dragging={dragging} />}
            {active.length > 0 && <InProgress demos={active} />}
            {library.data &&
              (matches.length > 0 ? (
                <DemoList matches={matches} plays={library.data.plays} player={session.player} />
              ) : (
                active.length === 0 && (
                  <div className={styles.empty}>
                    <p className="soft">Your plays show up here.</p>
                    {phone && (
                      <Button variant="next" icon="upload" onClick={upload.pick}>
                        Upload a demo
                      </Button>
                    )}
                  </div>
                )
              ))}
          </>
        ) : (
          library.data && <AllPlays library={library.data} player={session.player} />
        )}
      </div>
    </div>
  )
}

/** "Steam and FACEIT linked": the accounts new matches come in from. */
function Linked({ linked }: { linked: readonly ProviderId[] }) {
  if (linked.length === 0) return null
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
