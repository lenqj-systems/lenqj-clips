import { usePageTitle } from './usePageTitle'

/**
 * Stands in for a page that is registered but not built yet, so its links and routes already
 * work. Every placeholder is replaced before a release; a test lists any that remain.
 */
export function PagePlaceholder({ title }: { title: string }) {
  usePageTitle(title)
  return (
    <div className="page" data-placeholder="">
      <h1 className="t-headline">{title}</h1>
    </div>
  )
}
