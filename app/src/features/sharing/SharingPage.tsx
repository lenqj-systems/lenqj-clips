import { useState } from 'react'
import { pathTo } from '../../app/features'
import { useSessionState } from '../../app/session'
import { autoPosts, destinations, platforms, type PlatformDefinition } from '../../config/destinations'
import { useAdapter } from '../../data/hooks'
import { ago, compact, count } from '../../domain/format'
import type { PageSettings, PlatformLink, Post } from '../../domain/sharing'
import type { Player } from '../../domain/types'
import { Button, ButtonLink } from '../../ui/Button'
import { Icon } from '../../ui/Icon'
import { useNotice } from '../../ui/notice'
import { Avatar, Picture } from '../../ui/Picture'
import { Progress } from '../../ui/Progress'
import { Section } from '../../ui/Section'
import { StatusPill } from '../connect/parts/StatusPill'
import { SwitchRow } from '../../ui/SwitchRow'
import { useKeepFocus } from '../connect/parts/useKeepFocus'
import { CopyLinkButton } from '../../ui/CopyLinkButton'
import styles from './SharingPage.module.css'
import { usePublicAddress } from '../../ui/usePublicAddress'
import { useSharingSettings } from './useSharing'

/** The player's page, the sites their videos go to on their own, and what went there. */
export default function SharingPage() {
  const { session } = useSessionState()
  const settings = useSharingSettings()

  if (!session) return null
  const data = settings.data

  return (
    <div className="page">
      <header className={styles.head}>
        <h1 className="t-headline">Sharing</h1>
      </header>
      {data ? (
        <>
          <div className={styles.cards}>
            <YourPage player={session.player} page={data.page} />
            <PostAutomatically links={data.platforms} />
          </div>
          {data.posts.length > 0 && <Posted posts={data.posts} />}
        </>
      ) : (
        settings.error !== undefined && <p className="soft">Sharing didn’t load. Refresh the page.</p>
      )}
    </div>
  )
}

/** Hold a switch's new place at once, and put it back if the server says no. */
function useOptimistic(server: boolean, save: (on: boolean) => Promise<void>) {
  const notice = useNotice()
  const [state, setState] = useState({ server, on: server })
  if (state.server !== server) setState({ server, on: server })
  const set = (on: boolean) => {
    setState((was) => ({ ...was, on }))
    save(on).catch(() => {
      setState((was) => ({ ...was, on: !on }))
      notice('That didn’t save. Try again.')
    })
  }
  return [state.on, set] as const
}

function YourPage({ player, page }: { player: Player; page: PageSettings }) {
  const adapter = useAdapter()
  const profilePath = pathTo('profile', { handle: player.id })
  const address = usePublicAddress(profilePath)
  const [stats, setStats] = useOptimistic(page.showStats, (on) => adapter.sharing.setPageShows('stats', on))
  const [trust, setTrust] = useOptimistic(page.showTrust, (on) => adapter.sharing.setPageShows('trust', on))

  return (
    <section aria-labelledby="sharing-page" className={styles.card}>
      <h2 id="sharing-page" className={styles.cardTitle}>
        Your page
      </h2>
      <div className={styles.who}>
        <Avatar name={player.name} picture={player.avatar} size={64} radius={16} />
        <div className={styles.whoText}>
          <p className={styles.address}>{address?.label ?? player.name}</p>
          <p className={`${styles.line} num`}>
            {compact(page.followers)} followers · {count(page.plays, 'play', 'plays')} · {count(page.montages, 'montage', 'montages')}
          </p>
        </div>
      </div>
      <div className={styles.pageButtons}>
        {address && <CopyLinkButton url={address.url} size="md" />}
        {profilePath && (
          <ButtonLink to={profilePath} iconEnd="arrow">
            View page
          </ButtonLink>
        )}
      </div>
      <div className={styles.switches}>
        <SwitchRow label="Stats" note="Rating, K/D, ADR, headshots and win rate." on={stats} onChange={setStats} />
        <SwitchRow label="Trust" note="Our estimate." on={trust} onChange={setTrust} />
      </div>
      <p className={styles.note}>Plays show there once you post them.</p>
    </section>
  )
}

function PostAutomatically({ links }: { links: readonly PlatformLink[] }) {
  return (
    <section aria-labelledby="sharing-auto" className={styles.card}>
      <h2 id="sharing-auto" className={styles.cardTitle}>
        Post automatically
      </h2>
      <div className={styles.platforms}>
        {platforms().map((destination) => {
          const link = links.find((l) => l.platform === destination.id)
          return link ? <PlatformBlock key={destination.id} name={destination.name} copy={destination.platform} link={link} /> : null
        })}
      </div>
    </section>
  )
}

function PlatformBlock({ name, copy, link }: { name: string; copy: PlatformDefinition; link: PlatformLink }) {
  const adapter = useAdapter()
  const notice = useNotice()
  const linked = link.status === 'linked'
  const line = link.status === 'signing-in' ? 'Signing in' : linked ? `Linked as ${link.account ?? name}` : copy.idle
  // Link and Unlink swap the block's controls: the focus stays on the block.
  const [keepRef, arm] = useKeepFocus<HTMLDivElement>()

  const start = () => {
    arm()
    adapter.sharing.linkPlatform(link.platform).catch(() => notice(`${name} didn’t link. Try again.`))
  }
  const stop = () => {
    arm()
    adapter.sharing.unlinkPlatform(link.platform).catch(() => notice('That didn’t work. Try again.'))
  }

  return (
    <div ref={keepRef} tabIndex={-1} role="group" aria-label={name} className={styles.platform}>
      <div className={styles.platformHead}>
        <div className={styles.platformText}>
          <h3 className={styles.platformName}>{name}</h3>
          <p className={styles.line}>{line}</p>
        </div>
        {link.status !== 'signing-in' && <StatusPill tone={linked ? 'on' : 'off'}>{linked ? 'Linked' : 'Not linked'}</StatusPill>}
      </div>
      {linked ? (
        <>
          {autoPosts.list().map((post) => (
            <AutoSwitch key={post.id} platform={link.platform} post={post.id} label={post.label} on={link.auto[post.id] ?? false} />
          ))}
          <div className={styles.unlink}>
            <Button variant="text" onClick={stop}>
              {copy.unlink}
            </Button>
          </div>
        </>
      ) : (
        <div className={styles.linkRow}>
          <Button disabled={link.status === 'signing-in'} aria-busy={link.status === 'signing-in' || undefined} onClick={start}>
            {copy.link}
          </Button>
        </div>
      )}
    </div>
  )
}

function AutoSwitch({ platform, post, label, on }: { platform: string; post: string; label: string; on: boolean }) {
  const adapter = useAdapter()
  const [value, set] = useOptimistic(on, (next) => adapter.sharing.setAutoPost(platform, post, next))
  return <SwitchRow label={label} on={value} onChange={set} className={styles.autoSwitch} />
}

function Posted({ posts }: { posts: readonly Post[] }) {
  return (
    <Section title="Posted" className={styles.posted}>
      <ul className={styles.posts}>
        {posts.map((post) => (
          <PostRow key={post.id} post={post} />
        ))}
      </ul>
    </Section>
  )
}

function PostRow({ post }: { post: Post }) {
  const adapter = useAdapter()
  const notice = useNotice()
  const where = destinations.find(post.platform)?.name ?? post.platform
  // Try again gives way to the upload's bar: the focus stays on the row.
  const [keepRef, arm] = useKeepFocus<HTMLLIElement>()
  const retry = () => {
    arm()
    adapter.sharing.retryPost(post.id).catch(() => notice('That didn’t work. Try again.'))
  }

  return (
    <li ref={keepRef} tabIndex={-1} className={styles.post}>
      <span className={styles.thumb}>
        <Picture picture={post.picture} alt="" />
      </span>
      <div className={styles.postText}>
        <p className={styles.postTitle}>{post.title}</p>
        <p className={styles.line}>
          {where} · {ago(post.sentAt)}
        </p>
      </div>
      <div className={styles.postState}>
        {post.status.kind === 'live' && (
          <span className={styles.live}>
            <Icon name="check" size={16} stroke={2.2} />
            Live
          </span>
        )}
        {post.status.kind === 'posting' && (
          <span className={styles.posting}>
            <Progress label={`Posting · ${post.status.progress}%`} value={post.status.progress / 100} />
          </span>
        )}
        {post.status.kind === 'failed' && (
          <>
            <span className={styles.failed}>
              <Icon name="warn" size={16} />
              Couldn’t post
            </span>
            <Button size="sm" aria-label={`Try posting ${post.title} again`} onClick={retry}>
              Try again
            </Button>
          </>
        )}
      </div>
    </li>
  )
}
