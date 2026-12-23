import { pathTo } from '../../app/features'
import { useSessionState } from '../../app/session'
import { autoPosts, destinations, platforms, type PlatformDefinition } from '../../config/destinations'
import { offered } from '../../config/site'
import { useAdapter } from '../../data/hooks'
import { ago, amount } from '../../domain/format'
import type { PageSettings, PageShows, PlatformLink, Post } from '../../domain/sharing'
import type { Player } from '../../domain/types'
import { DidNotLoad } from '../../parts/DidNotLoad'
import { useFailed } from '../../parts/useFailed'
import { useSwitch } from '../../parts/useSwitch'
import { Button, ButtonLink } from '../../ui/Button'
import { cx } from '../../ui/cx'
import { Facts } from '../../ui/Facts'
import { Icon } from '../../ui/Icon'
import { PageHead } from '../../ui/PageHead'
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
      <PageHead title="Sharing" />
      {data ? (
        <>
          <div className={styles.cards}>
            <YourPage player={session.player} page={data.page} />
            {offered('posting') && <PostAutomatically links={data.platforms} />}
          </div>
          {data.posts.length > 0 && <Posted posts={data.posts} />}
        </>
      ) : (
        settings.error !== undefined && <DidNotLoad what="Sharing" retry={settings.retry} />
      )}
    </div>
  )
}

/** Too long for one line, it goes on after the slash and keeps the name whole. */
function Address({ label }: { label: string }) {
  const name = label.lastIndexOf('/') + 1
  return (
    <>
      {label.slice(0, name)}
      <wbr />
      {label.slice(name)}
    </>
  )
}

function YourPage({ player, page }: { player: Player; page: PageSettings }) {
  const profilePath = pathTo('profile', { handle: player.id })
  const address = usePublicAddress(profilePath)

  return (
    <section aria-labelledby="sharing-page" className={styles.card}>
      <h2 id="sharing-page" className={styles.cardTitle}>
        Your page
      </h2>
      <div className={styles.who}>
        <Avatar name={player.name} picture={player.avatar} size={64} radius={16} />
        <div className={styles.whoText}>
          <p className={styles.address}>{address ? <Address label={address.label} /> : player.name}</p>
          <Facts
            facts={[amount(page.followers, 'follower'), amount(page.plays, 'play'), amount(page.montages, 'montage')]}
            className={styles.counts}
          />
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
        <ShowSwitch what="stats" label="Stats" note="Rating, K/D, ADR, headshots and win rate." on={page.showStats} />
        {offered('trust') && <ShowSwitch what="trust" label="Trust" note="Our estimate." on={page.showTrust} />}
      </div>
      <p className={styles.note}>Plays show there once you post them.</p>
    </section>
  )
}

/** What the page shows visitors besides the plays. */
function ShowSwitch({ what, label, note, on }: { what: PageShows; label: string; note: string; on: boolean }) {
  const adapter = useAdapter()
  const [shown, set] = useSwitch({ server: on, change: (next) => adapter.sharing.setPageShows(what, next), otherwise: 'That didn’t save. Try again.' })
  return <SwitchRow label={label} note={note} on={shown} onChange={set} />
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
  const failed = useFailed()
  const linked = link.status === 'linked'
  const line = link.status === 'signing-in' ? 'Signing in' : linked ? `Linked as ${link.account ?? name}` : copy.idle
  // Link and Unlink swap the block's controls: the focus stays on the block.
  const [keepRef, arm] = useKeepFocus<HTMLDivElement>()

  const start = () => {
    arm()
    adapter.sharing.linkPlatform(link.platform).catch(failed(`${name} didn’t link. Try again.`))
  }
  const stop = () => {
    arm()
    adapter.sharing.unlinkPlatform(link.platform).catch(failed('That didn’t work. Try again.'))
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
  const [value, set] = useSwitch({ server: on, change: (next) => adapter.sharing.setAutoPost(platform, post, next), otherwise: 'That didn’t save. Try again.' })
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
  const failed = useFailed()
  const where = destinations.find(post.platform)?.name ?? post.platform
  // Try again gives way to the upload's bar: the focus stays on the row.
  const [keepRef, arm] = useKeepFocus<HTMLLIElement>()
  const retry = () => {
    arm()
    adapter.sharing.retryPost(post.id).catch(failed('That didn’t work. Try again.'))
  }

  return (
    <li ref={keepRef} tabIndex={-1} className={styles.post}>
      <span className={styles.thumb}>
        <Picture picture={post.picture} alt="" />
      </span>
      <div className={styles.postText}>
        <p className={styles.postTitle}>{post.title}</p>
        <Facts facts={[where, ago(post.sentAt)]} className={styles.counts} />
      </div>
      <div className={cx(styles.postState, post.status.kind === 'live' && styles.postLive)}>
        {post.status.kind === 'live' && (
          <span className={styles.live}>
            <Icon name="check" size={16} stroke={2.2} />
            Live
          </span>
        )}
        {post.status.kind === 'posting' && (
          <span className={styles.posting}>
            <Progress label="Posting" figure={`${post.status.progress}%`} value={post.status.progress / 100} />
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
