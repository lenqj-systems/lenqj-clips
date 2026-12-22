import { useId, useRef, useState, type KeyboardEvent } from 'react'
import { pathTo } from '../../../app/features'
import { platforms } from '../../../config/destinations'
import { offered } from '../../../config/site'
import { useAdapter } from '../../../data/hooks'
import type { PlatformStatus, PostStatus, VideoShare } from '../../../domain/sharing'
import type { DownloadTarget, Player } from '../../../domain/types'
import { useDownload } from '../../../parts/useDownload'
import { useFailed } from '../../../parts/useFailed'
import { postedLine } from '../../../parts/usePosted'
import { Button, ButtonLink } from '../../../ui/Button'
import { cx } from '../../../ui/cx'
import { Icon } from '../../../ui/Icon'
import { useRemembered } from '../../../ui/useRemembered'
import type { ViewerItem } from '../../../viewer/types'
import { StatusPill } from '../../connect/parts/StatusPill'
import { useKeepFocus } from '../../connect/parts/useKeepFocus'
import { usePublicAddress } from '../../../ui/usePublicAddress'
import { useShare } from '../useSharing'
import { CopyLinkButton } from '../../../ui/CopyLinkButton'
import styles from './SharePanel.module.css'
import { StoryCard } from './StoryCard'

export type ShareFormat = 'link' | 'story'

const FORMATS: Readonly<Record<ShareFormat, { label: string; use: string }>> = {
  link: { label: 'Link', use: 'Chats and Discord' },
  story: { label: 'Story', use: '9:16 for Instagram' },
}

/** What this build of the site can share as. */
const OFFERED: readonly [ShareFormat, ...ShareFormat[]] = offered('story') ? ['link', 'story'] : ['link']

interface SharePanelProps {
  item: ViewerItem
  target: DownloadTarget
  player: Player
  /** The story's width: a miniature in the phone's sheet. */
  storyWidth: number
  /** The panel's own heading; a sheet has its title already. */
  heading?: string
  headingId?: string
}

/** Share one of the player's own videos: its link or its story, then the sites it can go to. Posted, it can be taken back. */
export function SharePanel({ item, target, player, storyWidth, heading, headingId }: SharePanelProps) {
  const adapter = useAdapter()
  const failed = useFailed()
  const download = useDownload()
  const share = useShare(target)
  const [format, choose] = useRemembered('lenqj.share.format', OFFERED)
  const [downloading, setDownloading] = useState(false)
  const tiles = useRef<(HTMLButtonElement | null)[]>([])
  const link = usePublicAddress(pathTo('play-public', { playId: target.id }))
  const page = usePublicAddress(pathTo('profile', { handle: player.id }))
  const sharingPath = pathTo('sharing')
  // Download story, Make private and Post turn off or give way once pressed: the focus stays in the
  // panel, so Escape still closes the panel and not the viewer.
  const [keepRef, arm] = useKeepFocus<HTMLDivElement>()

  // The format tiles are one choice: the arrows move it, as in any group of radio buttons.
  const onTilesKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const keys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']
    if (!keys.includes(event.key)) return
    event.preventDefault()
    const step = event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 1
    const nextIndex = (OFFERED.indexOf(format) + step + OFFERED.length) % OFFERED.length
    const next = OFFERED[nextIndex]
    if (!next) return
    choose(next)
    tiles.current[nextIndex]?.focus()
  }

  const publish = () => {
    adapter.sharing.publish(target).catch(failed('The link doesn’t open yet. Try again.'))
  }

  const makePrivate = () => {
    arm()
    adapter.sharing.unpublish(target).catch(failed('That didn’t save. Try again.'))
  }

  const downloadStory = () => {
    arm()
    setDownloading(true)
    void download(adapter.sharing.requestStory(target), 'The story didn’t download. Try again.').then((done) => {
      setDownloading(false)
      if (done) publish()
    })
  }

  return (
    <div ref={keepRef} tabIndex={-1} className={styles.panel}>
      {heading && (
        <h2 id={headingId} className={styles.heading}>
          {heading}
        </h2>
      )}

      {OFFERED.length > 1 && (
        <div role="radiogroup" aria-label="Share as" className={styles.tiles} onKeyDown={onTilesKeyDown}>
          {OFFERED.map((id, index) => {
            const on = id === format
            return (
              <button
                key={id}
                ref={(node) => {
                  tiles.current[index] = node
                }}
                type="button"
                role="radio"
                aria-checked={on}
                tabIndex={on ? 0 : -1}
                className={styles.tile}
                onClick={() => choose(id)}
              >
                <span aria-hidden="true" className={cx(styles.shape, id === 'story' ? styles.tall : styles.wide)} />
                <span aria-hidden="true" className={styles.check}>
                  {on && <Icon name="check" size={12} stroke={2.6} />}
                </span>
                <span className={styles.tileLabel}>{FORMATS[id].label}</span>
                <span className={styles.tileUse}>{FORMATS[id].use}</span>
              </button>
            )
          })}
        </div>
      )}

      {format === 'link' ? (
        <div className={styles.format}>
          {link && (
            <>
              <p className={styles.address}>
                <Icon name="link" size={16} />
                <span className={styles.addressText}>{link.label}</span>
              </p>
              <CopyLinkButton url={link.url} variant="next" size="md" block withIcon={false} onCopied={publish} />
            </>
          )}
          {share.data?.posted ? (
            <div className={styles.public}>
              <p className={styles.small}>{postedLine(true)}</p>
              <Button size="sm" onClick={makePrivate}>
                Make private
              </Button>
            </div>
          ) : (
            <p className={styles.small}>Copying the link posts it to the community.</p>
          )}
        </div>
      ) : (
        <div className={styles.format}>
          <div className={styles.story}>
            <StoryCard
              picture={item.picture}
              name={item.band.name}
              avatar={item.band.avatar}
              title={item.title}
              meta={item.band.meta}
              address={page?.label ?? player.name}
              width={storyWidth}
            />
            <p className={styles.storyLine}>With your name and link on it.</p>
          </div>
          <Button variant="next" block icon="download" disabled={downloading} aria-busy={downloading || undefined} onClick={downloadStory}>
            {downloading ? 'Downloading story' : 'Download story'}
          </Button>
        </div>
      )}

      {offered('posting') && (
        <>
          <PostTo target={target} rows={share.data?.platforms ?? []} sharingPath={sharingPath} arm={arm} />
          {sharingPath && (
            <ButtonLink to={sharingPath} variant="text" iconEnd="arrow" className={styles.auto}>
              Post automatically
            </ButtonLink>
          )}
        </>
      )}
    </div>
  )
}

interface PostToProps {
  target: DownloadTarget
  /** Where the video stands on each site. */
  rows: VideoShare['platforms']
  sharingPath: string | undefined
  arm: () => void
}

/** A row per site: post there, or link it first on Sharing. */
function PostTo({ target, rows, sharingPath, arm }: PostToProps) {
  const adapter = useAdapter()
  const failed = useFailed()
  const titleId = useId()

  const post = (platform: string) => {
    arm()
    adapter.sharing.postTo(platform, target).catch(failed('That didn’t post. Try again.'))
  }

  return (
    <section aria-labelledby={titleId} className={styles.postTo}>
      <h3 id={titleId} className={styles.postToTitle}>
        Post to
      </h3>
      <ul className={styles.rows}>
        {platforms().map((destination) => {
          const row = rows.find((r) => r.platform === destination.id)
          if (!row) return null
          const line = rowLine(row.status, row.post, row.account, destination.platform)
          return (
            <li key={destination.id} className={styles.row}>
              <span className={styles.rowText}>
                <span className={styles.rowName}>{destination.name}</span>
                <span className={styles.rowLine}>{line}</span>
              </span>
              <RowAction
                name={destination.name}
                status={row.status}
                post={row.post}
                sharingPath={sharingPath}
                onPost={() => post(destination.id)}
              />
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function rowLine(
  status: PlatformStatus,
  post: PostStatus | undefined,
  account: string | undefined,
  copy: { uploading: string; live: string },
): string {
  if (status === 'signing-in') return 'Signing in'
  if (status === 'off') return 'Not linked'
  if (post?.kind === 'posting') return copy.uploading
  if (post?.kind === 'live') return copy.live
  if (post?.kind === 'failed') return 'Couldn’t post'
  return account ? `Linked as ${account}` : 'Linked'
}

interface RowActionProps {
  name: string
  status: PlatformStatus
  post: PostStatus | undefined
  sharingPath: string | undefined
  onPost: () => void
}

function RowAction({ name, status, post, sharingPath, onPost }: RowActionProps) {
  if (status === 'signing-in') return null
  if (status === 'off')
    return sharingPath ? (
      <ButtonLink to={sharingPath} size="sm" aria-label={`Link ${name}`}>
        Link
      </ButtonLink>
    ) : null
  if (post?.kind === 'live') return <StatusPill tone="on">Posted</StatusPill>
  if (post?.kind === 'posting')
    return (
      <Button size="sm" disabled aria-busy="true">
        Posting
      </Button>
    )
  return (
    <Button size="sm" aria-label={`${post?.kind === 'failed' ? 'Try again on' : 'Post to'} ${name}`} onClick={onPost}>
      {post?.kind === 'failed' ? 'Try again' : 'Post'}
    </Button>
  )
}
