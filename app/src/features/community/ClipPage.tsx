import { useId } from 'react'
import { Link, useParams } from 'react-router-dom'
import { pathTo } from '../../app/features'
import { useSessionState } from '../../app/session'
import { usePageTitle } from '../../app/usePageTitle'
import { useHashScroll } from '../../app/useHashScroll'
import { ago, compact, duration } from '../../domain/format'
import type { ClipThread } from '../../domain/social'
import { FollowButton } from '../../parts/FollowButton'
import { ButtonLink } from '../../ui/Button'
import { cx } from '../../ui/cx'
import { Icon } from '../../ui/Icon'
import { Keyline } from '../../ui/Keyline'
import { LowerThird } from '../../ui/LowerThird'
import { Avatar, Frame, Picture } from '../../ui/Picture'
import { Pill } from '../../ui/Pill'
import { usePhone } from '../../ui/useMediaQuery'
import { useNow } from '../../ui/useNow'
import { ClipRow } from './parts/ClipRow'
import { CommentField, CommentList } from './parts/Comments'
import { CopyLinkButton } from '../../ui/CopyLinkButton'
import { Missing } from './parts/Missing'
import { RepButton } from './parts/RepButton'
import { useOpenClips } from './parts/useOpenClips'
import { useClipThread } from './useSocial'
import { commentCount, followers, place } from './words'
import styles from './ClipPage.module.css'

/** One clip on its own page: the video, who made it, +rep, the comments and more from them. */
export default function ClipPage() {
  const { clipId = '' } = useParams()
  const { data, loading, error } = useClipThread(clipId)
  // While another clip's answer is still on screen, this one is loading.
  const thread = data?.clip.id === clipId ? data : undefined
  usePageTitle(thread?.clip.title)
  if (!thread) return <Missing waiting={loading || Boolean(data)} error={error} />
  return <ClipView thread={thread} />
}

function ClipView({ thread }: { thread: ClipThread }) {
  const { clip, comments, more, repGiven } = thread
  const { session } = useSessionState()
  const phone = usePhone()
  const now = useNow()
  const open = useOpenClips()
  const commentsTitle = useId()
  useHashScroll(true)

  const mine = session?.player.id === clip.creator.id
  const length = duration(clip.durationSec)
  const creatorPage = pathTo('creator', { creatorId: clip.creator.id })
  const upload = `${pathTo('sign-in') ?? '/'}?next=${encodeURIComponent(pathTo('plays') ?? '/')}`
  const watch = () => open([clip, ...more], 0)

  const frame = (
    <Frame ratio={phone ? '9 / 16' : '16 / 9'} radius={phone ? 0 : mine ? 11 : 'var(--r-frame)'}>
      <Picture picture={clip.picture} alt="" eager />
      <Pill numeric className={styles.length}>
        {length}
      </Pill>
      <LowerThird
        name={clip.creator.name}
        avatar={clip.creator.avatar}
        title={clip.title}
        meta={place(clip) ?? `${compact(clip.rep)} +rep`}
        size={phone ? 'md' : 'lg'}
        className={styles.band}
      />
      <span aria-hidden="true" className={styles.play}>
        <Icon name="play" size={phone ? 20 : 24} />
      </span>
    </Frame>
  )

  return (
    <div className={cx('page', styles.page)}>
      <article className={styles.main}>
        <button type="button" className={styles.video} onClick={watch} aria-label={`Play ${clip.title}, ${length}`}>
          {mine && !phone ? <Keyline className={styles.keyline}>{frame}</Keyline> : frame}
        </button>

        <header className={styles.head}>
          <h1 className={cx(styles.title, 't-headline')}>{clip.title}</h1>
          <p className={cx(styles.line, 'num')}>
            {compact(clip.views)} views · Posted {ago(clip.postedAt, now)}
          </p>
        </header>

        <div className={styles.by}>
          <div className={styles.creator}>
            <Avatar name={clip.creator.name} picture={clip.creator.avatar} size={42} radius={10} />
            <div className={styles.creatorText}>
              {creatorPage ? (
                <Link to={creatorPage} className={styles.creatorName}>
                  {clip.creator.name}
                </Link>
              ) : (
                <span className={styles.creatorName}>{clip.creator.name}</span>
              )}
              <span className={cx(styles.followers, 'num')}>{followers(clip.creator.followers)}</span>
            </div>
            {!mine && <FollowButton creator={clip.creator} />}
          </div>
          <div className={styles.actions}>
            <RepButton clip={clip} given={repGiven} size={phone ? 'md' : 'sm'} block={phone} />
            <CopyLinkButton size={phone ? 'md' : 'sm'} block={phone} />
          </div>
        </div>
      </article>

      {/* Below the clip, the comments run on as long as they are; more from the creator stays beside the clip. */}
      <section id="comments" aria-labelledby={commentsTitle} className={styles.comments}>
        <h2 id={commentsTitle} className="t-title-sm">
          {commentCount(comments.length)}
        </h2>
        <CommentList comments={comments} />
        <CommentField clipId={clip.id} className={styles.field} />
      </section>

      <aside className={styles.aside}>
        {more.length > 0 && (
          <section>
            <h2 className={cx(styles.asideTitle, 't-title-sm')}>More from {clip.creator.name}</h2>
            <ol className={styles.more}>
              {more.map((other, index) => (
                <li key={other.id}>
                  <ClipRow
                    clip={other}
                    meta={`${compact(other.views)} views · ${ago(other.postedAt, now)}`}
                    own={mine}
                    onOpen={() => open(more, index)}
                  />
                </li>
              ))}
            </ol>
          </section>
        )}
        {!session && (
          <div className={styles.invite}>
            <p className={styles.inviteTitle}>Your demos have plays like this.</p>
            <ButtonLink to={upload} variant="next" icon="upload" block>
              Upload a demo
            </ButtonLink>
          </div>
        )}
      </aside>
    </div>
  )
}
