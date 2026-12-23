import { useParams } from 'react-router-dom'
import { pathTo } from '../../app/features'
import { useSessionState } from '../../app/session'
import { usePageTitle } from '../../app/usePageTitle'
import type { CreatorPage as CreatorPageData } from '../../domain/social'
import { Missing } from '../../parts/Missing'
import { BackLink } from '../../ui/BackLink'
import { ClipCard } from '../../ui/ClipCard'
import { cx } from '../../ui/cx'
import { Empty } from '../../ui/Empty'
import { PersonHeader } from './parts/PersonHeader'
import { PostOne } from './parts/PostOne'
import { TallShelf, WideShelf } from './parts/Shelves'
import { useOpenClips } from './parts/useOpenClips'
import { useCreatorPage } from './useSocial'
import { repFacts, viewsAndRep, winLabel } from './words'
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
  // Beside the name when there are more to choose from: a single clip is already under Clips.
  const best = clips.length > 1 ? [...clips].sort((a, b) => b.rep - a.rep)[0] : undefined

  return (
    <div className={cx('page', styles.page)}>
      <BackLink to={pathTo('community')} label="Community" className={styles.back} />
      <PersonHeader
        person={creator}
        wins={wins.map(winLabel)}
        self={self}
        aside={
          best && (
            <ClipCard
              clip={best}
              shape="wide"
              badge="Best clip"
              own={self}
              facts={repFacts(best)}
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
            facts={repFacts}
            onOpen={(index) => open(clips, index)}
          />
          <WideShelf
            title="Videos"
            clips={videos}
            own={self}
            facts={viewsAndRep}
            onOpen={(index) => open(videos, index)}
          />
        </div>
      ) : (
        self ? <PostOne /> : <Empty line="Nothing posted yet." />
      )}
    </div>
  )
}
