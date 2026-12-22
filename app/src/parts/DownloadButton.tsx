import { formatsFirstFor } from '../config/formats'
import { useAdapter } from '../data/hooks'
import type { DownloadResult, DownloadTarget, FormatId, VideoFiles } from '../domain/types'
import { Button, type ButtonSize, type ButtonVariant } from '../ui/Button'
import { Menu } from '../ui/Menu'
import { usePhone } from '../ui/useMediaQuery'
import { useDownload } from './useDownload'

interface Look {
  /** The video's files, when they are known: only the shapes it has are offered. */
  video?: VideoFiles | undefined
  /** Red where downloading is the next step. */
  variant?: ButtonVariant
  size?: ButtonSize
  block?: boolean
  align?: 'start' | 'end'
}

/** Download one of the player's plays or montages. */
export function DownloadButton({ target, ...look }: Look & { target: DownloadTarget }) {
  const adapter = useAdapter()
  return <DownloadMenu ask={(format) => adapter.requestDownload(target, format)} {...look} />
}

/** Download, in the shape the screen suits first: 9:16 on a phone, 16:9 on a computer. */
export function DownloadMenu({ ask, video, variant = 'next', size, block, align }: Look & { ask: (format: FormatId) => Promise<DownloadResult> }) {
  const phone = usePhone()
  const download = useDownload()
  const get = (format: FormatId) => void download(ask(format))

  const shapes = formatsFirstFor(phone).filter((format) => !video || video[format.id])
  const [only, another] = shapes
  if (only && !another) {
    return (
      <Button variant={variant} size={size} block={block} icon="download" onClick={() => get(only.id)}>
        Download
      </Button>
    )
  }

  return (
    <Menu
      label="Download"
      items={shapes.map((format) => ({ id: format.id, label: format.label, detail: format.use, onSelect: () => get(format.id) }))}
      align={align}
      trigger={(props) => (
        // On a phone the shapes come up from the bottom, so nothing opens under the button.
        <Button {...props} variant={variant} size={size} block={block} icon="download" iconEnd={phone ? undefined : 'down'}>
          Download
        </Button>
      )}
    />
  )
}
