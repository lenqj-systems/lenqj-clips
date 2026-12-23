import type { ChildNode, Container, PluginCreator } from 'postcss'

/**
 * A tap leaves `:hover` on what it touched: on a phone a card stays lifted, its title underlined.
 * So every `:hover` in the styles applies only where there is a pointer to hover with.
 *
 * Where a tap is also how something shows (a chart's figures), the rule says so itself, inside
 * `@media (hover: hover), (hover: none)`, and is left as written.
 */
export const hoverNeedsAPointer: PluginCreator<void> = () => ({
  postcssPlugin: 'hover-needs-a-pointer',
  Once(root, { AtRule }) {
    root.walkRules(/:hover/, (rule) => {
      if (namesHover(rule)) return
      const hovered = rule.clone({ selectors: rule.selectors.filter((selector) => selector.includes(':hover')) })
      const others = rule.selectors.filter((selector) => !selector.includes(':hover'))
      const media = new AtRule({ name: 'media', params: '(hover: hover)', source: rule.source })
      media.append(hovered)
      rule.after(media)
      if (others.length > 0) rule.selectors = others
      else rule.remove()
    })
  },
})
hoverNeedsAPointer.postcss = true

/** Whether a media query around it already asks what can hover. */
function namesHover(node: ChildNode | Container | undefined): boolean {
  if (!node || node.type === 'root' || node.type === 'document') return false
  if (node.type === 'atrule' && 'params' in node && String(node.params).includes('hover')) return true
  return namesHover(node.parent as Container | undefined)
}
