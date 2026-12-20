/** The props of the panel a tab shows: pair it with Tabs and the same `panelId`. */
export function tabPanelProps(panelId: string, value: string) {
  return { id: `${panelId}-${value}`, role: 'tabpanel', 'aria-labelledby': `${panelId}-${value}-tab`, tabIndex: -1 } as const
}
