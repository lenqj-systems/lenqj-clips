/**
 * The interface's icons: one 20-unit grid, one line, round caps. Drawn for LENQJ;
 * add one here and it is available to every <Icon>.
 */
export const ICONS = {
  play: '<path d="M6 3.8v12.4l10.2-6.2z" fill="currentColor" stroke="none"/>',
  pause: '<path d="M7 4.5v11M13 4.5v11"/>',
  search: '<circle cx="8.5" cy="8.5" r="5.5"/><path d="M13 13l4.5 4.5"/>',
  upload: '<path d="M10 13V3.5M6 7.5l4-4 4 4M3.5 13.5v3h13v-3"/>',
  download: '<path d="M10 3.5V13M6 9l4 4 4-4M3.5 13.5v3h13v-3"/>',
  arrow: '<path d="M4 10h12M11.5 5.5L16 10l-4.5 4.5"/>',
  back: '<path d="M12.5 4.5L7 10l5.5 5.5"/>',
  next: '<path d="M7.5 4.5L13 10l-5.5 5.5"/>',
  file: '<path d="M5 2.5h6.5l4 4v11H5z"/><path d="M11.5 2.5v4h4"/>',
  check: '<path d="M4.5 10.5l3.5 3.5 7.5-8"/>',
  warn: '<path d="M10 3L18.2 17H1.8z"/><path d="M10 8.3v4.2M10 14.6v.4"/>',
  link: '<path d="M8.5 11.5a3.5 3.5 0 0 0 5 0l2.5-2.5a3.5 3.5 0 0 0-5-5L10 5"/><path d="M11.5 8.5a3.5 3.5 0 0 0-5 0L4 11a3.5 3.5 0 0 0 5 5l1-1"/>',
  x: '<path d="M5 5l10 10M15 5L5 15"/>',
  plus: '<path d="M10 4v12M4 10h12"/>',
  more: '<g fill="currentColor" stroke="none"><circle cx="4.5" cy="10" r="1.6"/><circle cx="10" cy="10" r="1.6"/><circle cx="15.5" cy="10" r="1.6"/></g>',
  down: '<path d="M5 8l5 5 5-5"/>',
  up: '<path d="M5 12l5-5 5 5"/>',
  people: '<circle cx="7.5" cy="7" r="3"/><path d="M2.5 16.5c.6-2.8 2.6-4.5 5-4.5s4.4 1.7 5 4.5"/><path d="M13 4.3a3 3 0 0 1 0 5.4M14.6 12.2c1.5.6 2.5 2 2.9 4.3"/>',
  clips: '<rect x="5" y="2.5" width="10" height="15" rx="2.5"/><path d="M8.6 7.4v5.2l4.2-2.6z" fill="currentColor" stroke="none"/>',
  bars: '<path d="M4 16.5V11M8 16.5V6M12 16.5V9M16 16.5V3.5"/>',
  flag: '<path d="M5 17.5V3"/><path d="M5 3.8h10l-2.2 3.6L15 11H5"/>',
  cut: '<circle cx="5.5" cy="14.5" r="2.5"/><circle cx="14.5" cy="14.5" r="2.5"/><path d="M7.3 12.6L15 3.5M12.7 12.6L5 3.5"/>',
  out: '<path d="M11 3.5h5.5V9M16.5 3.5L9 11"/><path d="M14 12v4.5H3.5V6H8"/>',
  share: '<path d="M10 12.5V3.2M6.6 6.4L10 3l3.4 3.4"/><path d="M4.5 10.5v4.7c0 .8.7 1.5 1.5 1.5h8c.8 0 1.5-.7 1.5-1.5v-4.7"/>',
  screen: '<rect x="2.5" y="3.5" width="15" height="10" rx="1.5"/><path d="M7 16.5h6M10 13.5v3"/>',
  reset: '<path d="M4 10a6 6 0 1 0 1.8-4.3"/><path d="M4 3.5v3.2h3.2"/>',
  comment: '<path d="M4.5 4h11c.8 0 1.5.7 1.5 1.5v7c0 .8-.7 1.5-1.5 1.5H9l-3.5 3v-3h-1c-.8 0-1.5-.7-1.5-1.5v-7C3 4.7 3.7 4 4.5 4z"/>',
  sound: '<path d="M3.5 8v4h2.8l3.7 3.2V4.8L6.3 8z"/><path d="M13 7.6a3.4 3.4 0 0 1 0 4.8M15.2 5.4a6.5 6.5 0 0 1 0 9.2"/>',
  silent: '<path d="M3.5 8v4h2.8l3.7 3.2V4.8L6.3 8z"/><path d="M13.2 8l4 4M17.2 8l-4 4"/>',
  whole: '<path d="M3.5 7.5v-4h4M12.5 3.5h4v4M16.5 12.5v4h-4M7.5 16.5h-4v-4"/>',
  shield: '<path d="M10 2.5l6 2.2v4.6c0 4-2.6 6.7-6 8.2-3.4-1.5-6-4.2-6-8.2V4.7z"/>',
} as const

export type IconName = keyof typeof ICONS
