import postcss from 'postcss'
import { describe, expect, it } from 'vitest'
import { hoverNeedsAPointer } from './hoverNeedsAPointer'

const plain = (css: string) => css.replace(/\s+/g, ' ').replace(/ ?([{}]) ?/g, '$1')
const compile = (css: string) => plain(postcss([hoverNeedsAPointer()]).process(css, { from: undefined }).css)

describe('hoverNeedsAPointer', () => {
  it('keeps a hover to the screens with a pointer', () => {
    expect(compile('.card:hover { color: red }')).toBe(plain('@media (hover: hover) { .card:hover { color: red } }'))
  })

  it('leaves the keyboard focus beside it everywhere', () => {
    const css = compile('.card:hover .title, .card:focus-visible .title { color: red }')
    expect(css).toBe(plain('.card:focus-visible .title { color: red } @media (hover: hover) { .card:hover .title { color: red } }'))
  })

  it('keeps the width a rule was written for', () => {
    const css = compile('@media (max-width: 720px) { .card:hover { color: red } }')
    expect(css).toBe(plain('@media (max-width: 720px) { @media (hover: hover) { .card:hover { color: red } } }'))
  })

  it('leaves what a tap shows as written', () => {
    const css = '@media (hover: hover), (hover: none) { .bar:hover .tip { display: block } }'
    expect(compile(css)).toBe(plain(css))
  })
})
