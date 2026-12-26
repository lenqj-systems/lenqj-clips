import { useId, useState, type FormEvent, type KeyboardEvent } from 'react'
import { useSessionState } from '../app/session'
import { useSignInHere } from '../app/useSignInHere'
import { useAdapter } from '../data/hooks'
import { shortAgo } from '../domain/format'
import type { Comment } from '../domain/social'
import { Button, ButtonLink } from '../ui/Button'
import { cx } from '../ui/cx'
import { Avatar } from '../ui/Picture'
import { TextInput } from '../ui/TextField'
import { useNow } from '../ui/useNow'
import styles from './Comments.module.css'
import { useFailed } from './useFailed'

const MAX = 500

/** What people said under a video, newest first: portrait or initial, the name and its age, the words. */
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
              <time className={styles.age} dateTime={comment.postedAt}>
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
 * The field to write a comment in. Post turns red once there is something to post; a visitor is asked to sign in.
 * Arrow keys stay in the field instead of moving the viewer to another clip.
 */
export function CommentField({ videoId, className }: { videoId: string; className?: string }) {
  const adapter = useAdapter()
  const { session } = useSessionState()
  const signInHere = useSignInHere()
  const failed = useFailed()
  const fieldId = useId()
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)

  if (!session) {
    return (
      <ButtonLink to={signInHere} size="sm" className={cx(styles.signIn, className)}>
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
      .addComment(videoId, draft)
      .then(() => setDraft(''))
      .catch(failed('Couldn’t post your comment. Try again.'))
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
      <TextInput
        id={fieldId}
        className={styles.input}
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
