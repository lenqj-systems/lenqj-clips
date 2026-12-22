import { Link, useLocation, useParams } from 'react-router-dom'
import { pathTo, signedInHome } from '../../app/features'
import { useSessionState } from '../../app/session'
import { usePageTitle } from '../../app/usePageTitle'
import { useAdapter } from '../../data/hooks'
import { ago, compact, count, duration } from '../../domain/format'
import type { PublicVideo, PublicVideoCard, PublicVideoPage, VideoComment } from '../../domain/sharing'
import { FollowButton } from '../../parts/FollowButton'
import { Button, ButtonLink } from '../../ui/Button'
import { useNotice } from '../../ui/notice'
import { Avatar, Picture } from '../../ui/Picture'
import { Pill } from '../../ui/Pill'
import { CopyLinkButton } from '../../ui/CopyLinkButton'
import { PlayStage } from './parts/PlayStage'
import styles from './PublicPlayPage.module.css'
import { usePublicAddress } from '../../ui/usePublicAddress'
import { usePublicVideo } from './useSharing'

/** "40 min", "1 h", "2 d": how long ago a comment was written, short. */
function since(iso: string, now: number = Date.now()): string {
  const minutes = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60_000))
  if (minutes < 1) return 'now'
  if (minutes < 60) return `${minutes} min`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} h`
  return `${Math.floor(hours / 24)} d`
}

/** "Posted 2 days ago", "Posted yesterday". */
function postedLine(video: PublicVideo): string {
  const when = ago(video.postedAt)
  return `${compact(video.views)} views · Posted ${when.charAt(0).toLowerCase()}${when.slice(1)}`
}

/** What a link to a play or montage opens: the video, who made it, +rep and comments, and more from them. */
export default function PublicPlayPage() {
  const { playId = '' } = useParams()
  const resource = usePublicVideo(playId)
  const page = resource.data
  usePageTitle(page ? page.video.title : resource.loading ? undefined : 'Not found')

  if (resource.loading && !page) return null
  if (!page) return <Missing />
  return <PublicVideoView page={page} />
}

function Missing() {
  const { session } = useSessionState()
  return (
    <div className={`page ${styles.missing}`}>
      <h1 className="t-headline">Nothing here.</h1>
      <p className="soft">This play isn’t public, or the link is wrong.</p>
      <ButtonLink to={session ? signedInHome() : '/'} variant="next">
        Go home
      </ButtonLink>
    </div>
  )
}

function PublicVideoView({ page }: { page: PublicVideoPage }) {
  const { session } = useSessionState()
  const location = useLocation()
  const { video, more, mine } = page
  const here = usePublicAddress(location.pathname)
  const signIn = `${pathTo('sign-in') ?? '/'}?next=${encodeURIComponent(location.pathname)}`
  const ownerPage = pathTo('profile', { handle: video.owner.id })

  return (
    <div className={`page ${styles.layout}`}>
      <div className={styles.main}>
        <PlayStage
          key={video.id}
          picture={video.picture}
          name={video.owner.name}
          avatar={video.owner.avatar}
          title={video.title}
          meta={video.meta}
          durationSec={video.durationSec}
        />
        <div className={styles.titles}>
          <h1 className={styles.title}>{video.title}</h1>
          <p className={`${styles.views} num`}>{postedLine(video)}</p>
        </div>

        <div className={styles.byline}>
          <div className={styles.owner}>
            {ownerPage ? (
              <Link to={ownerPage} className={styles.ownerLink}>
                <Avatar name={video.owner.name} picture={video.owner.avatar} size={44} radius={11} />
                <span className={styles.ownerText}>
                  <span className={styles.ownerName}>{video.owner.name}</span>
                  <span className={`${styles.small} num`}>{compact(video.owner.followers)} followers</span>
                </span>
              </Link>
            ) : (
              <span className={styles.ownerName}>{video.owner.name}</span>
            )}
            {!mine && <FollowButton creator={video.owner} size="md" />}
          </div>
          <div className={styles.actions}>
            <Rep video={video} mine={mine} signedIn={session !== null} signIn={signIn} />
            {here && <CopyLinkButton url={here.url} size="md" />}
          </div>
        </div>

        <Comments comments={video.comments} canSignIn={!session} signIn={signIn} />
      </div>

      <aside className={styles.aside}>
        {more.length > 0 && <More name={video.owner.name} cards={more} />}
        {!session && (
          <section aria-labelledby="public-cta" className={styles.cta}>
            <h2 id="public-cta" className={styles.ctaTitle}>
              Your demos have plays like this.
            </h2>
            <ButtonLink to={`${pathTo('sign-in') ?? '/'}?next=${encodeURIComponent(pathTo('plays') ?? '/')}`} variant="next" icon="upload" block>
              Upload a demo
            </ButtonLink>
          </section>
        )}
      </aside>
    </div>
  )
}

/** +rep: a visitor signs in first; on your own video it is only a count. */
function Rep({ video, mine, signedIn, signIn }: { video: PublicVideo; mine: boolean; signedIn: boolean; signIn: string }) {
  const adapter = useAdapter()
  const notice = useNotice()
  const amount = (
    <>
      +rep <span className="num">{compact(video.rep)}</span>
    </>
  )
  if (mine)
    return (
      <span className={styles.repCount}>{amount}</span>
    )
  if (!signedIn)
    return (
      <ButtonLink to={signIn} aria-label="Sign in to give +rep">
        {amount}
      </ButtonLink>
    )
  return (
    <Button
      aria-pressed={video.repGiven}
      onClick={() => {
        adapter.sharing.setRep(video.id, !video.repGiven).catch(() => notice('That didn’t work. Try again.'))
      }}
    >
      {amount}
    </Button>
  )
}

function Comments({ comments, canSignIn, signIn }: { comments: readonly VideoComment[]; canSignIn: boolean; signIn: string }) {
  return (
    <section aria-labelledby="public-comments" className={styles.comments}>
      <h2 id="public-comments" className={styles.commentsTitle}>
        {comments.length > 0 ? count(comments.length, 'comment', 'comments') : 'No comments yet'}
      </h2>
      {comments.length > 0 && (
        <ul className={styles.commentList}>
          {comments.map((comment) => (
            <li key={comment.id} className={styles.comment}>
              <Avatar name={comment.author.name} picture={comment.author.avatar} size={32} />
              <div className={styles.commentText}>
                <p className={styles.commentHead}>
                  <span className={styles.commentName}>{comment.author.name}</span>{' '}
                  <span className={`${styles.small} num`}>{since(comment.writtenAt)}</span>
                </p>
                <p className={styles.commentBody}>{comment.text}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
      {canSignIn && (
        <ButtonLink to={signIn} className={styles.commentSignIn}>
          Sign in to comment
        </ButtonLink>
      )}
    </section>
  )
}

function More({ name, cards }: { name: string; cards: readonly PublicVideoCard[] }) {
  return (
    <section aria-labelledby="public-more" className={styles.more}>
      <h2 id="public-more" className={styles.moreTitle}>
        More from {name}
      </h2>
      <ul className={styles.moreList}>
        {cards.map((card) => {
          const to = pathTo('play-public', { playId: card.id })
          return to ? (
            <li key={card.id}>
              <Link to={to} className={styles.moreRow}>
                <span className={styles.moreThumb}>
                  <Picture picture={card.picture} alt="" />
                  <Pill numeric className={styles.moreDuration}>
                    {duration(card.durationSec)}
                  </Pill>
                </span>
                <span className={styles.moreText}>
                  <span className={styles.moreName}>{card.title}</span>
                  <span className={`${styles.small} num`}>
                    {compact(card.views)} views · {ago(card.postedAt)}
                  </span>
                </span>
              </Link>
            </li>
          ) : null
        })}
      </ul>
    </section>
  )
}
