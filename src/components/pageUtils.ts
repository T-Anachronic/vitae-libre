import { closestCenter, pointerWithin } from '@dnd-kit/core'
import type { CollisionDetection, DragEndEvent, DragMoveEvent } from '@dnd-kit/core'
import { templates } from '../model/templates'
import type { Block, BlockType, Cv, ZoneId } from '../model/types'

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
  const index = candidates.findIndex((block) => {
    const rect = buttons.find((button) => button.dataset.blockId === block.id)?.getBoundingClientRect()
    return rect !== undefined && y < rect.top + rect.height / 2
  })
  return { zone, index: index === -1 ? candidates.length : index }
}


export function blockPreview(block: Block, cv: Cv): string[] {
  if (block.type === 'identity') {
    return [cv.basics.name, cv.basics.label].filter((field) => field.visible && field.value.trim()).map((field) => field.value.trim())
  }
  if ('text' in block) return block.text.trim() ? [block.text.trim()] : []
  return block.items.map((item) => {
    let heading: string[]
    if ('position' in item) heading = [item.position, item.organization]
    else if ('degree' in item) heading = [item.degree, item.institution]
    else if ('level' in item) heading = [item.name, item.level]
    else heading = [item.name, item.role]
    const text = heading.map((value) => value.trim()).filter(Boolean).join(' · ')
    if (text) return text
    return Object.entries(item).filter(([key, value]) => key !== 'id' && typeof value === 'string' && value.trim()).map(([, value]) => String(value).trim()).join(' · ')
  }).filter(Boolean)
}

