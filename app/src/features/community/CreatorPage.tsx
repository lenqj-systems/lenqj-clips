import { Link, useParams } from 'react-router-dom'
import { pathTo } from '../../app/features'
import { useSessionState } from '../../app/session'
import { usePageTitle } from '../../app/usePageTitle'
import { compact, dots, views } from '../../domain/format'
import type { CreatorPage as CreatorPageData } from '../../domain/social'
import { Missing } from '../../parts/Missing'
import { ClipCard } from '../../ui/ClipCard'
import { cx } from '../../ui/cx'
import { Icon } from '../../ui/Icon'
import { PersonHeader } from './parts/PersonHeader'
import { TallShelf, WideShelf } from './parts/Shelves'
import { useOpenClips } from './parts/useOpenClips'
import { useCreatorPage } from './useSocial'
import { personLine, repLine, viewsAndRep, winLabel } from './words'
import styles from './CreatorPage.module.css'

/** A creator's public page: who they are, what they won, their clips and their videos. */
export default function CreatorPage() {
  const { creatorId = '' } = useParams()
  const { data, loading, error, retry } = useCreatorPage(creatorId)
  // While another creator's answer is still on screen, this one is loading.
  const page = data?.creator.id === creatorId ? data : undefined
  usePageTitle(page?.creator.name)
  if (!page) return <Missing waiting={loading || Boolean(data)} error={error} retry={retry} />
  return <CreatorView page={page} />
}

function CreatorView({ page }: { page: CreatorPageData }) {
  const { creator, wins, clips, videos } = page
  const { session } = useSessionState()
  const open = useOpenClips()
  const self = session?.player.id === creator.id
  const best = [...clips].sort((a, b) => b.rep - a.rep)[0]
  const community = pathTo('community')

  return (
    <div className={cx('page', styles.page)}>
      {community && (
        <Link to={community} className={styles.back}>
          <Icon name="back" size={16} />
          Community
        </Link>
      )}
      <PersonHeader
        person={creator}
        line={personLine(creator.followers, [
          [clips.length, 'clip'],
          [videos.length, 'video'],
        ])}
        wins={wins.map(winLabel)}
        self={self}
        aside={
          best && (
            <ClipCard
              clip={best}
              shape="wide"
              badge="Best clip"
              own={self}
              line={repLine(best)}
              onOpen={() => open(clips, clips.indexOf(best))}
            />
          )
        }
      />
      {clips.length || videos.length ? (
        <div className={styles.shelves}>
          <TallShelf
            title="Clips"
            clips={clips}
            own={self}
            line={repLine}
            phoneLine={(clip) => `${compact(clip.rep)} +rep`}
            onOpen={(index) => open(clips, index)}
          />
          <WideShelf
            title="Videos"
            clips={videos}
            own={self}
            line={viewsAndRep}
            phoneLine={(clip) => dots(clip.creator.name, views(clip.views))}
            onOpen={(index) => open(videos, index)}
          />
        </div>
      ) : (
        <p className={styles.empty}>Nothing posted yet.</p>
      )}
    </div>
  )
}
