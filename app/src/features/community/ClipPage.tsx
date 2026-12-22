import { useParams } from 'react-router-dom'
import { pathTo } from '../../app/features'
import { usePageTitle } from '../../app/usePageTitle'
import { compact } from '../../domain/format'
import { Missing } from '../../parts/Missing'
import { VideoPage } from '../../parts/VideoPage'
import { useClipThread } from './useSocial'
import { place } from './words'

/** One clip of the community on its own page. */
export default function ClipPage() {
  const { clipId = '' } = useParams()
  const { data, loading, error, retry } = useClipThread(clipId)
  // While another clip's answer is still on screen, this one is loading.
  const thread = data?.clip.id === clipId ? data : undefined
  usePageTitle(thread?.clip.title)
  if (!thread) return <Missing waiting={loading || Boolean(data)} error={error} retry={retry} />

  const { clip, repGiven, comments, more } = thread
  return (
    <VideoPage
      video={{ ...clip, meta: place(clip) ?? `${compact(clip.rep)} +rep` }}
      repGiven={repGiven}
      comments={comments}
      creatorPage={pathTo('creator', { creatorId: clip.creator.id })}
      more={more.map((other) => ({ ...other, to: pathTo('clip', { clipId: other.id }) }))}
    />
  )
}
