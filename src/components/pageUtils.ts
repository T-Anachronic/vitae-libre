import { closestCenter, pointerWithin } from '@dnd-kit/core'
import type { CollisionDetection, DragEndEvent, DragMoveEvent } from '@dnd-kit/core'
import { templates } from '../model/templates'
import type { BlockType, Cv, ZoneId } from '../model/types'

export type DragSource = { kind: 'library'; blockType: BlockType; title: string } |
  { kind: 'block'; blockId: string; zone: ZoneId; title: string }
export type DropTarget = { zone: ZoneId; index: number }

export function zoneLabel(cv: Cv, zoneId: ZoneId): string {
  if (zoneId === 'side') return 'Zone latérale'
  return templates[cv.templateId].zones.find((zone) => zone.id === zoneId)?.label ?? zoneId
}

export const collisionDetection: CollisionDetection = (args) => {
  const pointer = pointerWithin(args)
  if (args.pointerCoordinates && pointer.length === 0) return []
  const collisions = args.pointerCoordinates ? pointer : closestCenter(args)
  const blocks = collisions.filter((collision) => collision.data?.droppableContainer.data.current?.kind === 'block')
  return blocks.length ? blocks : collisions
}

export function dropTarget(event: DragMoveEvent | DragEndEvent, cv: Cv): DropTarget | null {
  if (!event.over) return null
  const data = event.over.data.current
  const zone = data?.zone as ZoneId | undefined
  if (!zone || !templates[cv.templateId].zones.some((item) => item.id === zone)) return null
  const source = event.active.data.current as DragSource | undefined
  const initial = event.activatorEvent
  let y: number | undefined
  if ('clientY' in initial && typeof initial.clientY === 'number') y = initial.clientY + event.delta.y
  if (y === undefined || Number.isNaN(y)) {
    const rect = event.active.rect.current.translated
    y = rect ? rect.top + rect.height / 2 : event.over.rect.top + event.over.rect.height / 2
  }
  const candidates = cv.blocks.filter((block) => block.zone === zone && (source?.kind !== 'block' || block.id !== source.blockId))
  const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>('.page-block[data-block-id]'))
  // Page sous le pointeur (à défaut, la dernière dont le haut est au-dessus)
  const pages = Array.from(document.querySelectorAll<HTMLElement>('.page'))
  const pagePosition = pages.findIndex((page) => { const rect = page.getBoundingClientRect(); return y >= rect.top && y <= rect.bottom })
  const pageIndex = pagePosition !== -1 ? pagePosition : Math.max(0, pages.filter((page) => page.getBoundingClientRect().top <= y).length - 1)
  const index = candidates.findIndex((block) => {
    const own = buttons.filter((button) => button.dataset.blockId === block.id)
    const onPage = own.find((button) => button.closest('.page') === pages[pageIndex])
    if (onPage) { const rect = onPage.getBoundingClientRect(); return y < rect.top + rect.height / 2 }
    // Bloc absent de cette page : devant si ses morceaux sont sur une page suivante
    const firstPage = own.length ? pages.indexOf(own[0].closest<HTMLElement>('.page')!) : -1
    return firstPage > pageIndex
  })
  return { zone, index: index === -1 ? candidates.length : index }
}

