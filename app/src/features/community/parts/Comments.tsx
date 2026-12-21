import { useId, useState, type FormEvent, type KeyboardEvent } from 'react'
import { useLocation } from 'react-router-dom'
import { pathTo } from '../../../app/features'
import { useSessionState } from '../../../app/session'
import { useAdapter } from '../../../data/hooks'
import type { Comment } from '../../../domain/social'
import { Button, ButtonLink } from '../../../ui/Button'
import { cx } from '../../../ui/cx'
import { useNotice } from '../../../ui/notice'
import { Avatar } from '../../../ui/Picture'
import { useNow } from '../../../ui/useNow'
import { shortAgo } from '../words'
import styles from './Comments.module.css'

const MAX = 500

/** What people said under a clip, newest first: portrait or initial, the name and its age, the words. */
export function CommentList({ comments, className }: { comments: readonly Comment[]; className?: string }) {
  const now = useNow()
  if (!comments.length) return null
  return (
    <ol className={cx(styles.list, className)}>
      {comments.map((comment) => (
        <li key={comment.id} className={styles.comment}>
          <Avatar name={comment.author.name} picture={comment.author.avatar} size={32} />
          <div className={styles.body}>
            <p className={styles.who}>
              <span className={styles.name}>{comment.author.name}</span>{' '}
              <time className={cx(styles.age, 'num')} dateTime={comment.postedAt}>
                {shortAgo(comment.postedAt, now)}
              </time>
            </p>
            <p className={styles.text}>{comment.text}</p>
          </div>
        </li>
      ))}
    </ol>
  )
}

/**
 * The field under the comments. Post turns red once there is something to post; a visitor is asked to sign in.
 * Arrow keys stay in the field instead of moving the viewer to another clip.
 */
export function CommentField({ clipId, className }: { clipId: string; className?: string }) {
  const adapter = useAdapter()
  const { session } = useSessionState()
  const location = useLocation()
  const notice = useNotice()
  const fieldId = useId()
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)

  if (!session) {
    const here = encodeURIComponent(location.pathname)
    return (
      <ButtonLink to={`${pathTo('sign-in') ?? '/'}?next=${here}`} size="sm" className={cx(styles.signIn, className)}>
        Sign in to comment
      </ButtonLink>
    )
  }

  const ready = draft.trim().length > 0 && !sending
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!ready) return
    setSending(true)
    adapter.social
      .addComment(clipId, draft)
      .then(() => setDraft(''))
      .catch(() => notice('Couldn’t post your comment. Try again.'))
      .finally(() => setSending(false))
  }
  const keepKeys = (event: KeyboardEvent) => {
    if (event.key.startsWith('Arrow')) event.stopPropagation()
  }

  return (
    <form className={cx(styles.field, className)} onSubmit={submit} onKeyDown={keepKeys}>
      <label htmlFor={fieldId} className="visually-hidden">
        Add a comment
      </label>
      <input
        id={fieldId}
        className={styles.input}
        type="text"
        value={draft}
        maxLength={MAX}
        placeholder="Add a comment"
        autoComplete="off"
        enterKeyHint="send"
        onChange={(event) => setDraft(event.target.value)}
      />
      <Button type="submit" variant="next" size="sm" disabled={!ready}>
        Post
      </Button>
    </form>
  )
}
