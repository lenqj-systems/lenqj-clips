import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Link } from 'react-router-dom'
import { pathTo } from '../../app/features'
import type { CodesConnect, ProviderDefinition } from '../../config/providers'
import { useAdapter } from '../../data/hooks'
import { CodeRejected, codeProblems, type CodesConnection } from '../../domain/connections'
import { count, shortDate } from '../../domain/format'
import { matchTitle } from '../../domain/library'
import type { Library } from '../../domain/types'
import { Button } from '../../ui/Button'
import { Icon } from '../../ui/Icon'
import { Picture } from '../../ui/Picture'
import { useNotice } from '../../ui/notice'
import { usePhone } from '../../ui/useMediaQuery'
import styles from './ConnectPage.module.css'
import { CodeField } from './parts/CodeField'
import { StatusPill } from './parts/StatusPill'
import { SwitchRow } from '../../ui/SwitchRow'
import { useKeepFocus } from './parts/useKeepFocus'

interface CodesCardProps {
  provider: ProviderDefinition
  connect: CodesConnect
  connection: CodesConnection
  library: Library | undefined
}

const STATUS = {
  off: { tone: 'off', label: 'Not linked' },
  linked: { tone: 'on', label: 'Linked' },
  'needs-code': { tone: 'warn', label: 'Needs a new code' },
} as const

/** A provider linked with codes (Steam): the two codes, then the newest match, the messages switch and the quiet actions. */
export function CodesCard({ provider, connect, connection, library }: CodesCardProps) {
  const headingId = `connect-${provider.id}`
  const status = STATUS[connection.status]
  const [editing, setEditing] = useState(false)
  const showForm = connection.status !== 'linked' || editing
  // Linking, unlinking and Cancel swap the card's controls: the focus stays on the card.
  const [keepRef, arm] = useKeepFocus<HTMLElement>()

  return (
    <section ref={keepRef} tabIndex={-1} aria-labelledby={headingId} className={styles.card}>
      <div className={styles.cardHead}>
        <h2 id={headingId} className={styles.cardTitle}>
          {provider.name}
        </h2>
        <StatusPill tone={status.tone}>{status.label}</StatusPill>
      </div>
      <p className={styles.brings}>{connect.brings}</p>
      {showForm ? (
        <CodesForm
          // A new form for each state, so the codes start from what the server keeps.
          key={`${connection.status}-${String(editing)}`}
          provider={provider}
          connect={connect}
          connection={connection}
          focusFirst={editing}
          arm={arm}
          onDone={() => setEditing(false)}
          onCancel={editing ? () => setEditing(false) : undefined}
        />
      ) : (
        <Linked
          provider={provider}
          connect={connect}
          connection={connection}
          library={library}
          arm={arm}
          onChange={() => setEditing(true)}
        />
      )}
    </section>
  )
}

interface CodesFormProps {
  provider: ProviderDefinition
  connect: CodesConnect
  connection: CodesConnection
  /** Opened from Change codes: the first code takes the focus. */
  focusFirst: boolean
  arm: () => void
  onDone: () => void
  onCancel: (() => void) | undefined
}

function CodesForm({ provider, connect, connection, focusFirst, arm, onDone, onCancel }: CodesFormProps) {
  const adapter = useAdapter()
  const notice = useNotice()
  const fields = useRef(new Map<string, HTMLInputElement>())
  const [values, setValues] = useState<Record<string, string>>(() => ({ ...connection.codes }))
  const [tried, setTried] = useState(false)
  const [checking, setChecking] = useState(false)
  const [refused, setRefused] = useState<{ field: string; message: string } | null>(null)

  const problems = codeProblems(connect.codes, values, connection.stale)
  const shown = (field: string): string | undefined => {
    if (refused?.field === field) return refused.message
    const problem = problems[field]
    if (!problem) return undefined
    // A code the provider stopped accepting is pointed out at once; the rest after a try.
    const stale = connection.stale?.field === field && values[field]?.trim() === connection.stale.value
    return tried || stale ? problem : undefined
  }

  const focus = (field: string | undefined) => {
    if (field) fields.current.get(field)?.focus()
  }

  const first = connect.codes[0]?.id
  useEffect(() => {
    if (focusFirst && first) fields.current.get(first)?.focus()
  }, [focusFirst, first])

  const submit = () => {
    const wrong = connect.codes.find((field) => problems[field.id])
    if (wrong) {
      setTried(true)
      focus(wrong.id)
      return
    }
    arm()
    setChecking(true)
    setRefused(null)
    const codes = Object.fromEntries(connect.codes.map((field) => [field.id, values[field.id]?.trim() ?? '']))
    adapter.connections.linkCodes(provider.id, codes).then(
      () => onDone(),
      (error: unknown) => {
        // The fields come back on before the refused one takes the focus.
        flushSync(() => {
          setChecking(false)
          if (error instanceof CodeRejected) setRefused({ field: error.field, message: error.message })
        })
        if (error instanceof CodeRejected) focus(error.field)
        else notice('That didn’t work. Try again.')
      },
    )
  }

  return (
    <form
      noValidate
      className={styles.form}
      onSubmit={(event) => {
        event.preventDefault()
        if (!checking) submit()
      }}
    >
      <div className={styles.fields}>
        {connect.codes.map((field, index) => (
          <CodeField
            key={field.id}
            ref={(node) => {
              if (node) fields.current.set(field.id, node)
              else fields.current.delete(field.id)
            }}
            step={index + 1}
            label={field.label}
            placeholder={field.placeholder}
            value={values[field.id] ?? ''}
            disabled={checking}
            problem={shown(field.id)}
            onChange={(value) => {
              setValues((was) => ({ ...was, [field.id]: value }))
              if (refused?.field === field.id) setRefused(null)
            }}
          />
        ))}
      </div>
      <div className={styles.formEnd}>
        <a href={connect.help.url} target="_blank" rel="noopener noreferrer" className={styles.textLink}>
          {connect.help.label}
          <Icon name="out" size={15} />
        </a>
        <div className={styles.formButtons}>
          {onCancel && !checking && (
            <Button
              variant="text"
              onClick={() => {
                arm()
                onCancel()
              }}
            >
              Cancel
            </Button>
          )}
          {checking ? (
            <span role="status" className={styles.checking}>
              Checking
            </span>
          ) : (
            <Button type="submit" variant="next" className={styles.submit}>
              {connection.status === 'needs-code' ? connect.save : connect.link}
            </Button>
          )}
        </div>
      </div>
    </form>
  )
}

interface LinkedProps {
  provider: ProviderDefinition
  connect: CodesConnect
  connection: CodesConnection
  library: Library | undefined
  arm: () => void
  onChange: () => void
}

function Linked({ provider, connect, connection, library, arm, onChange }: LinkedProps) {
  const adapter = useAdapter()
  const notice = useNotice()
  const phone = usePhone()
  const [messages, setMessages] = useState({ server: connection.messages, on: connection.messages })
  if (messages.server !== connection.messages) setMessages({ server: connection.messages, on: connection.messages })

  const plays = pathTo('plays')
  const latest = connection.latestMatchId ? library?.matches.find((match) => match.id === connection.latestMatchId) : undefined

  const toggleMessages = (on: boolean) => {
    setMessages((was) => ({ ...was, on }))
    adapter.connections.setMessages(provider.id, on).catch(() => {
      setMessages((was) => ({ ...was, on: !on }))
      notice('That didn’t save. Try again.')
    })
  }

  const unlink = () => {
    arm()
    adapter.connections.unlink(provider.id).catch(() => notice('That didn’t work. Try again.'))
  }

  const latestText = latest && (
    <>
      <span className={styles.latestPicture}>
        <Picture picture={latest.picture} alt="" />
      </span>
      <span className={styles.latestText}>
        <span className={styles.latestTitle}>
          Latest: <span className={styles.nowrap}>{matchTitle(latest)}</span>
        </span>
        <span className={`${styles.latestLine} num`}>
          {shortDate(latest.playedOn)} · {count(latest.playIds.length, 'play', 'plays')}
        </span>
      </span>
    </>
  )

  return (
    <>
      {latest &&
        plays &&
        (phone ? (
          <Link to={plays} className={styles.latest}>
            {latestText}
            <span className={styles.latestGo}>
              <Icon name="arrow" size={17} />
              <span className="visually-hidden">My plays</span>
            </span>
          </Link>
        ) : (
          <div className={styles.latest}>
            {latestText}
            <Link to={plays} className={styles.latestLink}>
              My plays
              <Icon name="arrow" size={15} />
            </Link>
          </div>
        ))}
      <SwitchRow
        className={styles.switch}
        label={connect.messages.label}
        note={messages.on ? connect.messages.on : 'Off'}
        on={messages.on}
        onChange={toggleMessages}
      />
      <div className={styles.quiet}>
        <Button variant="text" onClick={onChange}>
          Change codes
        </Button>
        <Button variant="text" onClick={unlink}>
          {connect.unlink}
        </Button>
      </div>
    </>
  )
}
