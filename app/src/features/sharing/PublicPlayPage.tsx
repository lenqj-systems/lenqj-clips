import { useParams } from 'react-router-dom'
import { pathTo } from '../../app/features'
import { usePageTitle } from '../../app/usePageTitle'
import { Missing } from '../../parts/Missing'
import { VideoPage } from '../../parts/VideoPage'
import { usePublicVideo } from './useSharing'

/** What a link to a player's play or montage opens. */
export default function PublicPlayPage() {
  const { playId = '' } = useParams()
  const { data, loading, error, retry } = usePublicVideo(playId)
  // While another video's answer is still on screen, this one is loading.
  const page = data?.video.id === playId ? data : undefined
  usePageTitle(page?.video.title)
  if (!page) {
    return (
      <Missing waiting={loading || Boolean(data)} error={error} retry={retry} line="This video isn’t public, or the link is wrong" />
    )
  }

  const { video, more } = page
  return (
    <VideoPage
      video={{ ...video, creator: video.owner }}
      repGiven={video.repGiven}
      comments={video.comments}
      creatorPage={pathTo('profile', { handle: video.owner.id })}
      more={more.map((other) => ({ ...other, to: pathTo('play-public', { playId: other.id }) }))}
    />
  )
}
