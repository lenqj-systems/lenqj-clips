import { useId } from 'react'
import { Link } from 'react-router-dom'
import { pathTo, signInPath } from '../app/features'
import { useSessionState } from '../app/session'
import { useHashScroll } from '../app/useHashScroll'
import { ago, count, followers, known, postedAgo, rep, views } from '../domain/format'
import type { Comment } from '../domain/social'
import type { Clip, Creator } from '../domain/types'
import { ButtonLink } from '../ui/Button'
import { CopyLinkButton } from '../ui/CopyLinkButton'
import { cx } from '../ui/cx'
import { Facts } from '../ui/Facts'
import { Keyline } from '../ui/Keyline'
import { Avatar } from '../ui/Picture'
import { usePhone } from '../ui/useMediaQuery'
import { useNow } from '../ui/useNow'
import { VideoRow } from '../ui/VideoRow'
import { WholeScore } from '../ui/WholeScore'
import { CommentField, CommentList } from './Comments'
import { FollowButton } from './FollowButton'
import { RepButton } from './RepButton'
import styles from './VideoPage.module.css'
import { VideoStage } from './VideoStage'

interface VideoPageProps {
  video: Pick<Clip, 'id' | 'title' | 'picture' | 'video' | 'durationSec' | 'views' | 'rep' | 'postedAt' | 'creator'> & {
    /** On the band over the video itself: "Inferno, round 17", "AK-47", "5 kills". */
    facts: readonly string[]
  }
  /** Whether the player gave their +rep. */
  repGiven: boolean
  comments: readonly Comment[]
  /** The page about whoever made it. */
  creatorPage: string | undefined
  /** Other videos of theirs, each on its own page. */
  more: readonly (Pick<Clip, 'id' | 'title' | 'picture' | 'durationSec' | 'views' | 'postedAt'> & { to: string | undefined })[]
}

/** One video on its own page: the video, who made it, +rep, the comments and more from them. */
export function VideoPage({ video, repGiven, comments, creatorPage, more }: VideoPageProps) {
  const { creator } = video
  const { session } = useSessionState()
  const phone = usePhone()
  const now = useNow()
  const commentsTitle = useId()
  const moreTitle = useId()
  useHashScroll()

  const mine = session?.player.id === creator.id
  const hasAside = more.length > 0 || !session
  const framed = mine && !phone
  const stage = (
    <VideoStage
      key={video.id}
      video={video.video}
      picture={video.picture}
      durationSec={video.durationSec}
      band={{ name: creator.name, avatar: creator.avatar, title: video.title, facts: video.facts }}
      bandAtRest={false}
      viewOf={mine ? undefined : video.id}
      className={cx(styles.stage, framed && styles.framed)}
    />
  )

  return (
    <div className={cx('page', styles.page, !hasAside && styles.pair)}>
      <article className={styles.main}>
        {framed ? <Keyline as="div">{stage}</Keyline> : stage}

        <header className={styles.head}>
          <h1 className={cx(styles.title, 't-headline')}>
            <WholeScore>{video.title}</WholeScore>
          </h1>
          <Facts facts={known(views(video.views), mine && rep(video.rep), postedAgo(video.postedAt, now))} className={styles.facts} />
        </header>

        <div className={styles.by}>
          <div className={styles.creator}>
            <CreatorLink creator={creator} to={creatorPage} />
            {!mine && <FollowButton creator={creator} />}
          </div>
          <div className={styles.actions}>
            {!mine && <RepButton clip={video} given={repGiven} size={phone ? 'md' : 'sm'} block={phone} />}
            <CopyLinkButton size={phone ? 'md' : 'sm'} block={phone} />
          </div>
        </div>
      </article>

      {/* The comments run on as long as they are; more from the creator stays beside the video. */}
      <section id="comments" aria-labelledby={commentsTitle} className={styles.comments}>
        <h2 id={commentsTitle} className="t-title-sm">
          {comments.length ? count(comments.length, 'comment') : 'No comments yet'}
        </h2>
        {/* The newest comment is on top, so the player's own lands right under the field. */}
        <CommentField videoId={video.id} className={styles.field} />
        <CommentList comments={comments} />
      </section>

      {hasAside && (
        <aside className={styles.aside}>
          {more.length > 0 && (
            <section aria-labelledby={moreTitle}>
              <h2 id={moreTitle} className={cx(styles.asideTitle, 't-title-sm')}>
                More from {creator.name}
              </h2>
              <ol className={styles.more}>
                {more.map(({ to, ...other }) =>
                  to ? (
                    <li key={other.id}>
                      <VideoRow
                        title={other.title}
                        facts={[views(other.views), ago(other.postedAt, now)]}
                        picture={other.picture}
                        durationSec={other.durationSec}
                        own={mine}
                        to={to}
                      />
                    </li>
                  ) : null,
                )}
              </ol>
            </section>
          )}
          {!session && <Invite />}
        </aside>
      )}
    </div>
  )
}

function CreatorLink({ creator, to }: { creator: Creator; to: string | undefined }) {
  const who = (
    <>
      <Avatar name={creator.name} picture={creator.avatar} size={44} radius="var(--r-md)" />
      <span className={styles.creatorText}>
        <span className={styles.creatorName}>{creator.name}</span>
        <span className={styles.followers}>{followers(creator.followers)}</span>
      </span>
    </>
  )
  return to ? (
    <Link to={to} className={styles.creatorLink}>
      {who}
    </Link>
  ) : (
    <span className={styles.creatorLink}>{who}</span>
  )
}

/** For a visitor who followed a link here: what the site does for them. */
function Invite() {
  const titleId = useId()
  return (
    <section aria-labelledby={titleId} className={styles.invite}>
      <h2 id={titleId} className={styles.inviteTitle}>
        Your demos have plays like this
      </h2>
      <ButtonLink to={signInPath(pathTo('plays'))} variant="next" icon="upload" block>
        Upload a demo
      </ButtonLink>
    </section>
  )
}
