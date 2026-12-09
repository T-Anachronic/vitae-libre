import type { ZoneId } from './types'
import { isFirstPageOnly } from './templates'

// Hauteurs mesurées d'un bloc : totale (résumé, texte libre, identité, bloc vide)
// ou détaillée (titre, chaque élément, et le bas du bloc : marges et espacements).
export type BlockHeights = { total: number } | { title: number; items: number[]; tail?: number }
export type PaginationZone = { zone: ZoneId; blockIds: string[] }
export type PageCapacity = { first: Partial<Record<ZoneId, number>>; next: Partial<Record<ZoneId, number>> }
export type Piece = { blockId: string; from: number; to: number; title: boolean; tooLong: boolean }
export type PaginatedPage = { zones: Partial<Record<ZoneId, Piece[]>> }

const TOLERANCE = 0.5

export function paginate(zones: PaginationZone[], available: PageCapacity, heights: Record<string, BlockHeights>): PaginatedPage[] {
  const perZone = zones.map(({ zone, blockIds }) => ({ zone, pages: paginateZone(zone, blockIds, available, heights) }))
  const count = Math.max(1, ...perZone.map((item) => item.pages.length))
  return Array.from({ length: count }, (_, index) => {
    const page: PaginatedPage = { zones: {} }
    for (const { zone, pages } of perZone) {
      if (isFirstPageOnly(zone) && index > 0) continue
      page.zones[zone] = pages[index] ?? []
    }
    return page
  })
}

function paginateZone(zone: ZoneId, blockIds: string[], available: PageCapacity, heights: Record<string, BlockHeights>): Piece[][] {
  const pages: Piece[][] = [[]]
  if (isFirstPageOnly(zone)) {
    let used = 0
    for (const blockId of blockIds) {
      const h = heights[blockId]
      const measuredHeight = h
        ? 'total' in h ? h.total : h.title + h.items.reduce((sum, height) => sum + height, 0) + (h.tail ?? 0)
        : 0
      used += measuredHeight
      pages[0].push({
        blockId,
        from: 0,
        to: h && 'items' in h ? h.items.length : 0,
        title: true,
        tooLong: false,
      })
    }
    if (used > (available.first[zone] ?? 0) + TOLERANCE && pages[0].length > 0) {
      pages[0][pages[0].length - 1].tooLong = true
    }
    return pages
  }

  const capacity = (page: number) => Math.max(0, (page === 0 ? available.first[zone] : available.next[zone]) ?? 0)
  let page = 0
  let used = 0
  const nextPage = () => { page += 1; used = 0; pages[page] = [] }

  for (const blockId of blockIds) {
    const h: BlockHeights = heights[blockId] ?? { total: 0 }
    if ('total' in h) {
      while (true) {
        if (h.total <= capacity(page) - used + TOLERANCE) {
          pages[page].push({ blockId, from: 0, to: 0, title: true, tooLong: false })
          used += h.total
          break
        }
        if (used === 0 && h.total > capacity(page) && h.total > capacity(page + 1)) {
          pages[page].push({ blockId, from: 0, to: 0, title: true, tooLong: true })
          used = capacity(page)
          break
        }
        nextPage()
      }
      continue
    }

    const tail = h.tail ?? 0
    const count = h.items.length
    let index = 0
    while (index < count) {
      const first = index === 0
      const head = first ? h.title : 0
      const room = capacity(page) - used + TOLERANCE
      let end = index
      // L'espace sous le dernier élément peut tomber dans la marge du bas : il ne compte pas pour savoir si ça tient
      let cost = head
      while (end < count && cost + h.items[end] <= room) { cost += h.items[end]; end += 1 }
      cost += tail
      if (end === index) {
        // Le titre ne reste jamais seul : on passe à la page suivante.
        if (used > 0) { nextPage(); continue }
        // Colonne très courte en page 1 (bandes agrandies) : si l'élément tient sur la page suivante, il y va
        if (capacity(page + 1) > capacity(page) && head + h.items[index] + tail <= capacity(page + 1) + TOLERANCE) { nextPage(); continue }
        end = index + 1
        cost = head + h.items[index] + tail
      }
      pages[page].push({ blockId, from: index, to: end, title: first, tooLong: false })
      used += cost
      index = end
      if (index < count) nextPage()
    }
  }
  return pages
}

// Identifiant stable d'un morceau : le bloc lui-même pour le premier, sinon bloc + début
export function pieceKey(piece: Piece): string {
  return piece.from === 0 ? piece.blockId : `${piece.blockId}:${piece.from}`
}
