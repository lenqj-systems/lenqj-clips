import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { pathTo } from '../../app/features'
import { useSessionState } from '../../app/session'
import { useAdapter } from '../../data/hooks'
import { ago, count } from '../../domain/format'
import type { Mix, OwnMontage } from '../../domain/studio'
import type { Player } from '../../domain/types'
import { DidNotLoad } from '../../parts/DidNotLoad'
import { DownloadButton } from '../../parts/DownloadButton'
import { PostButton } from '../../parts/PostButton'
import { useFailed } from '../../parts/useFailed'
import { usePosted } from '../../parts/usePosted'
import { WorkButtons } from '../../parts/WorkButtons'
import type { Underway } from '../../parts/workStage'
import { AskFirst } from '../../ui/AskFirst'
import { ButtonLink, IconButton } from '../../ui/Button'
import { Empty } from '../../ui/Empty'
import { Menu } from '../../ui/Menu'
import { useNotice } from '../../ui/notice'
import { useKeepFocus } from '../../ui/useKeepFocus'
import { usePhone } from '../../ui/useMediaQuery'
import { VideoRow } from '../../ui/VideoRow'
import { WorkRow, WorkRows } from '../../ui/WorkRows'
import { useViewer } from '../../viewer/context'
import { ownMontageItem } from '../../viewer/items'
import { useDrafts, useMontages } from './hooks'
import styles from './Montages.module.css'
import { montageStage } from './montageStage'
import { StudioFrame } from './parts/StudioFrame'

type Made = Extract<OwnMontage['status'], { kind: 'ready' }>
type Of<Status> = OwnMontage & { status: Status }

const isMade = (montage: OwnMontage): montage is Of<Made> => montage.status.kind === 'ready'
const isUnderway = (montage: OwnMontage): montage is Of<Underway> => montage.status.kind !== 'ready'

/** The montages the player put together: what is on its way, then what is out, the newest first. */
export default function StudioMontagesPage() {
  const { session } = useSessionState()
  const { data: montages, error, retry } = useMontages()
  if (!session) return null
  return (
    <StudioFrame>
      {error !== undefined && !montages && <DidNotLoad what="Your montages" retry={retry} />}
      {montages && <Montages montages={montages} player={session.player} />}
    </StudioFrame>
  )
}

function Montages({ montages, player }: { montages: readonly OwnMontage[]; player: Player }) {
  const [block, keepFocus] = useKeepFocus<HTMLDivElement>()
  const maker = pathTo('studio-montage') ?? '/'
  const underway = montages.filter(isUnderway)
  const made = montages.filter(isMade)
  return (
    <div ref={block} tabIndex={-1} className={styles.page} onClickCapture={keepFocus}>
      {underway.length > 0 && <InProgress montages={underway} />}
      {made.length > 0 && <Finished montages={made} player={player} maker={maker} />}
      {montages.length === 0 && (
        <Empty line="Your montages show up here">
          <ButtonLink to={maker} variant="next">
            Make a montage
          </ButtonLink>
        </Empty>
      )}
    </div>
  )
}

/** On their way: in line, being made, or in trouble. */
function InProgress({ montages }: { montages: readonly Of<Underway>[] }) {
  const { studio } = useAdapter()
  const drafts = useDrafts()
  const notice = useNotice()

  /** What was picked is not lost with it, unless something else is being picked by now. */
  const cancel = async (montage: OwnMontage) => {
    await studio.removeMontage(montage.id)
    if (drafts.data && drafts.data.mix.playIds.length === 0) {
      await studio.setMix(copyOf(montage, drafts.data.mix))
      notice('Your picks are back in New montage')
    }
  }

  return (
    <WorkRows
      states={montages.map(({ status }) => montageStage(status))}
      meanwhile={`You can close this page. Your ${montages.length === 1 ? 'montage' : 'montages'} will be here.`}
    >
      {montages.map((montage) => {
        const stage = montageStage(montage.status)
        return (
          <WorkRow key={montage.id} name={montage.title} detail={count(montage.playIds.length, 'play')} picture={montage.picture} state={stage}>
            <WorkButtons
              name={montage.title}
              actions={stage.actions}
              act={{
                cancel: () => cancel(montage),
                remove: () => studio.removeMontage(montage.id),
                retry: () => studio.retryMontage(montage.id),
              }}
            />
          </WorkRow>
        )
      })}
    </WorkRows>
  )
}

/** A question about one of them, in the place of its buttons. */
interface Asking {
  id: string
  about: 'delete' | 'replace'
}

function Finished({ montages, player, maker }: { montages: readonly Of<Made>[]; player: Player; maker: string }) {
  const { studio } = useAdapter()
  const viewer = useViewer()
  const failed = useFailed()
  const navigate = useNavigate()
  const mix = useDrafts().data?.mix
  const [asking, setAsking] = useState<Asking>()
  const items = montages.map((montage) => ownMontageItem(montage, player))

  const copy = (montage: OwnMontage) => {
    if (mix) studio.setMix(copyOf(montage, mix)).then(() => navigate(maker), failed('That didn’t work. Try again.'))
  }
  const askToCopy = (montage: OwnMontage) => {
    const picking = mix !== undefined && mix.playIds.length > 0 && mix.playIds.join() !== montage.playIds.join()
    if (picking) setAsking({ id: montage.id, about: 'replace' })
    else copy(montage)
  }
  const remove = (montage: OwnMontage) => {
    setAsking(undefined)
    studio.removeMontage(montage.id).catch(failed('That didn’t work. Try again.'))
  }

  return (
    <ul className={styles.rows} aria-label="Your montages">
      {montages.map((montage, index) => (
        <li key={montage.id} className={styles.row}>
          <VideoRow
            own
            size="lg"
            title={montage.title}
            facts={[count(montage.playIds.length, 'play'), ago(montage.madeAt)]}
            picture={montage.picture}
            durationSec={montage.durationSec}
            onOpen={() => viewer.open(items, index)}
          />
          {asking?.id !== montage.id ? (
            // The newest one's Download is the next step, unless there is a question to answer first.
            <Actions montage={montage} next={index === 0 && !asking} onCopy={() => askToCopy(montage)} onDelete={() => setAsking({ id: montage.id, about: 'delete' })} />
          ) : asking.about === 'delete' ? (
            <AskFirst
              question="Delete this montage?"
              detail={montage.status.posted && 'It leaves the community too'}
              yes="Delete"
              no="Keep it"
              onYes={() => remove(montage)}
              onNo={() => setAsking(undefined)}
              className={styles.ask}
            />
          ) : (
            <AskFirst
              question="Replace your picks?"
              detail="They are still in New montage"
              yes="Replace"
              no="Keep them"
              onYes={() => copy(montage)}
              onNo={() => setAsking(undefined)}
              className={styles.ask}
            />
          )}
        </li>
      ))}
    </ul>
  )
}

function Actions({ montage, next, onCopy, onDelete }: { montage: Of<Made>; next: boolean; onCopy: () => void; onDelete: () => void }) {
  const phone = usePhone()
  const { id, title, status } = montage
  const target = { kind: 'montage', id } as const
  const [posted, toggle] = usePosted(target, status.posted)
  return (
    <div role="group" aria-label={title} className={styles.actions}>
      <DownloadButton target={target} video={status.video} variant={next ? 'next' : 'tonal'} align="end" />
      <span className={styles.post}>
        <PostButton posted={posted} onToggle={toggle} block short={phone} />
      </span>
      <Menu
        label={title}
        align="end"
        items={[
          { id: 'copy', label: 'Edit a copy', onSelect: onCopy },
          { id: 'delete', label: 'Delete', onSelect: onDelete },
        ]}
        trigger={(props) => <IconButton {...props} icon="more" label="More" />}
      />
    </div>
  )
}

/** The same plays under the same name, in the place of what was being picked. */
function copyOf({ playIds, title }: OwnMontage, mix: Mix): Mix {
  return { ...mix, playIds, title }
}
