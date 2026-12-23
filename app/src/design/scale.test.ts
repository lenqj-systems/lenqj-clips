import postcss, { type Declaration } from 'postcss'
import { describe, expect, it } from 'vitest'

/**
 * One scale for the whole site: tokens.css holds every size, corner, time and colour, and the pages read them.
 * A value of its own slips in easily and looks almost right, so this reads every stylesheet and names what is
 * off the scale, with its file and line.
 */
const sheets = import.meta.glob<string>('../**/*.css', { query: '?raw', import: 'default', eager: true })

interface Rule {
  says: string
  /** The properties it looks at. */
  of: RegExp
  /** Whether a value keeps to the scale. */
  keeps: (value: string) => boolean
}

/** Every length in px a value holds, without its sign. */
const lengths = (value: string) => [...value.matchAll(/(?<![\w.-])-?(\d+(?:\.\d+)?)px/g)].map((found) => Number(found[1]))
/** What is drawn on a video's picture grows with the picture. */
const onPicture = (value: string) => value.includes('cqw')
/** The three motions that are moments of their own: the band's wipe, the spot that breathes and the busy bar's travel. */
const MOMENTS = /\b(wipe|breathe|travel)\b/
const TIME = /(?<![\w-])(?!0s\b)[\d.]+m?s\b/

const RULES: readonly Rule[] = [
  {
    says: 'text takes its size from --text-*',
    of: /^font-size$/,
    keeps: (value) => onPicture(value) || value === 'inherit' || /^(min\([\d.]+vw, )?var\(--(text-\w+|name|title|fact)\)\)?$/.test(value),
  },
  {
    says: 'text takes its weight from --weight-*',
    of: /^font-weight$/,
    keeps: (value) => value === 'inherit' || /^var\(--weight-\w+\)$/.test(value),
  },
  {
    says: 'lines are as far apart as --lead-*, or as high as the box they fill',
    of: /^line-height$/,
    keeps: (value) => /^(1|inherit|var\(--lead-\w+\)|\d+px)$/.test(value),
  },
  {
    says: 'big titles are set tight with --track-title, and small text never is',
    of: /^letter-spacing$/,
    keeps: (value) => /^(0|normal|0\.\d+em|var\(--track-title\))$/.test(value),
  },
  {
    says: 'spaces are steps of 4px, or 2px and 6px inside a small control',
    of: /^((padding|margin)(-(top|right|bottom|left|inline|block)(-(start|end))?)?|(row-|column-)?gap)$/,
    keeps: (value) => onPicture(value) || lengths(value).every((px) => px % 4 === 0 || px === 2 || px === 6),
  },
  {
    says: 'corners come from --r-*',
    of: /^border(-\w+)*-radius$/,
    keeps: (value) => onPicture(value) || lengths(value).length === 0,
  },
  {
    says: 'things move at --fast, --open or --slow',
    of: /^(transition|animation)(-duration|-delay)?$/,
    keeps: (value) => MOMENTS.test(value) || !TIME.test(value),
  },
  {
    says: 'a transition names what moves, and moves nothing the page has to lay out again',
    of: /^transition(-property)?$/,
    keeps: (value) => !/\b(all|filter|width|height|top|left|right|bottom|margin|padding)\b|\bbackground\b(?!-)/.test(value),
  },
  {
    says: 'colours have a name in tokens.css',
    of: /^(?!--)/,
    keeps: (value) => !/#[\da-f]{3,8}\b/i.test(value),
  },
]

function offScale(rule: Rule): string[] {
  const found: string[] = []
  for (const [path, css] of Object.entries(sheets)) {
    // This folder's own files are where the scale is set.
    if (path.startsWith('./')) continue
    postcss.parse(css).walkDecls(rule.of, (declaration: Declaration) => {
      const value = declaration.value.replace(/\s+/g, ' ')
      if (!rule.keeps(value)) found.push(`${path.replace('../', '')}:${declaration.source?.start?.line} ${declaration.prop}: ${value}`)
    })
  }
  return found
}

describe('the scale', () => {
  it('has stylesheets to read', () => {
    expect(Object.keys(sheets).length).toBeGreaterThan(40)
  })

  it.each(RULES)('$says', (rule) => {
    expect(offScale(rule)).toEqual([])
  })
})
