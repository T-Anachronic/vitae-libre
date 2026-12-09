import { describe, expect, it } from 'vitest'
import { pageCapacity } from './pageMetrics'
import { paginate } from './pagination'
import type { BlockHeights } from './pagination'

const capacity = (first: number, next = first) => ({ first: { main: first, side: first, header: 100 }, next: { main: next, side: next } })
const items = (title: number, ...list: number[]): BlockHeights => ({ title, items: list })

describe('découpage en pages', () => {
  it('tient sur une seule page', () => {
    const pages = paginate([{ zone: 'main', blockIds: ['a', 'b'] }], capacity(500), { a: { total: 200 }, b: items(30, 50, 50) })
    expect(pages).toHaveLength(1)
    expect(pages[0].zones.main).toEqual([
      { blockId: 'a', from: 0, to: 0, title: true, tooLong: false },
      { blockId: 'b', from: 0, to: 2, title: true, tooLong: false },
    ])
  })

  it('déborde seulement dans la zone principale', () => {
    const pages = paginate(
      [{ zone: 'side', blockIds: ['s'] }, { zone: 'main', blockIds: ['a', 'b'] }],
      capacity(500), { s: { total: 100 }, a: { total: 400 }, b: { total: 300 } })
    expect(pages).toHaveLength(2)
    expect(pages[0].zones.side).toHaveLength(1)
    expect(pages[1].zones.side).toEqual([])
    expect(pages[1].zones.main?.map((piece) => piece.blockId)).toEqual(['b'])
  })

  it('coupe entre deux éléments, sans titre sur la suite', () => {
    const pages = paginate([{ zone: 'main', blockIds: ['a'] }], capacity(200), { a: items(40, 60, 60, 60, 60) })
    expect(pages[0].zones.main).toEqual([{ blockId: 'a', from: 0, to: 2, title: true, tooLong: false }])
    expect(pages[1].zones.main).toEqual([{ blockId: 'a', from: 2, to: 4, title: false, tooLong: false }])
  })

  it('laisse l’espace sous le dernier élément tomber dans la marge du bas', () => {
    const pages = paginate([{ zone: 'main', blockIds: ['a'] }], capacity(200), { a: { title: 40, items: [80, 80], tail: 20 } })
    expect(pages).toHaveLength(1)
    expect(pages[0].zones.main).toEqual([{ blockId: 'a', from: 0, to: 2, title: true, tooLong: false }])
  })

  it('passe à la page suivante plutôt que déborder d’une colonne très courte', () => {
    const pages = paginate([{ zone: 'main', blockIds: ['a'] }], capacity(50, 500), { a: items(30, 100, 100) })
    expect(pages[0].zones.main).toEqual([])
    expect(pages[1].zones.main).toEqual([{ blockId: 'a', from: 0, to: 2, title: true, tooLong: false }])
  })

  it('ne laisse jamais le titre seul en bas de page', () => {
    const pages = paginate([{ zone: 'main', blockIds: ['a', 'b'] }], capacity(200), { a: { total: 150 }, b: items(30, 40, 40) })
    expect(pages[0].zones.main).toHaveLength(1)
    expect(pages[1].zones.main).toEqual([{ blockId: 'b', from: 0, to: 2, title: true, tooLong: false }])
  })

  it('marque un bloc sans éléments plus long qu\'une page', () => {
    const pages = paginate([{ zone: 'main', blockIds: ['a', 'b', 'c'] }], capacity(200), { a: { total: 50 }, b: { total: 500 }, c: { total: 50 } })
    expect(pages.map((page) => page.zones.main?.map((piece) => piece.blockId))).toEqual([['a'], ['b'], ['c']])
    expect(pages[1].zones.main?.[0].tooLong).toBe(true)
  })

  it('place l\'en-tête seulement en page 1', () => {
    const pages = paginate(
      [{ zone: 'header', blockIds: ['h'] }, { zone: 'main', blockIds: ['a', 'b'] }],
      capacity(300, 600), { h: { total: 80 }, a: { total: 250 }, b: { total: 250 } })
    expect(pages).toHaveLength(2)
    expect(pages[0].zones.header).toHaveLength(1)
    expect(pages[1].zones.header).toBeUndefined()
    expect(pages[1].zones.main?.map((piece) => piece.blockId)).toEqual(['b'])
  })

  it('ne déplace pas une zone de pied et signale son débordement', () => {
    const pages = paginate(
      [{ zone: 'footer', blockIds: ['a', 'b'] }, { zone: 'main', blockIds: ['m'] }],
      { first: { footer: 100, main: 100 }, next: { main: 200 } },
      { a: { total: 60 }, b: { total: 60 }, m: { total: 150 } })
    expect(pages).toHaveLength(2)
    expect(pages[1].zones.footer).toBeUndefined()
    expect(pages[0].zones.footer?.at(-1)?.tooLong).toBe(true)
  })

  it('donne toute la hauteur aux colonnes des pages suivantes', () => {
    const { first, next } = pageCapacity('m14', {
      columnSplit: 30, headerHeight: 20, topHeight: 14, bottomHeight: 22, footerHeight: 8,
    })
    expect(next.main).toBeGreaterThan(first.main ?? 0)
  })
})
