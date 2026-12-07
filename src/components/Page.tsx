import { useLayoutEffect, useRef, useState } from 'react'
import type { Dispatch, KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent, ReactNode, RefObject } from 'react'
import { createPortal } from 'react-dom'
import { useDraggable, useDroppable } from '@dnd-kit/core'
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { defaultLayout } from '../model/cv'
import { blockLabels } from '../model/labels'
import type { Block, BlockType, Cv, ZoneId } from '../model/types'
import type { CvAction } from '../state/cvReducer'
import { zoneLabel } from './pageUtils'
import type { DragSource, DropTarget } from './pageUtils'
import { BlockContent } from './BlockContent'

export type IconName = 'models' | 'blocks' | 'information' | 'layout' | 'photo' | 'import' | 'plus' |
  'edit' | 'brush' | 'up' | 'down' | 'visible' | 'hidden' | 'duplicate' | 'delete'

export function Icon({ name }: { name: IconName }) {
  const paths: Record<IconName, ReactNode> = {
    models: <><rect x="3" y="3" width="7" height="8" rx="1" /><rect x="14" y="3" width="7" height="8" rx="1" /><rect x="3" y="15" width="7" height="6" rx="1" /><rect x="14" y="15" width="7" height="6" rx="1" /></>,
    blocks: <><rect x="3" y="4" width="18" height="4" rx="1" /><rect x="3" y="10" width="18" height="4" rx="1" /><rect x="3" y="16" width="18" height="4" rx="1" /></>,
    information: <><circle cx="12" cy="8" r="3" /><path d="M5 20c0-4 3-6 7-6s7 2 7 6" /></>,
    layout: <><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M9 3v18M9 9h12" /></>,
    photo: <><rect x="3" y="5" width="18" height="15" rx="2" /><circle cx="12" cy="12" r="3" /><path d="M8 5l1-2h6l1 2" /></>,
    import: <><path d="M12 3v12m-4-4 4 4 4-4M4 16v4h16v-4" /></>,
    plus: <path d="M12 5v14M5 12h14" />,
    edit: <><path d="M4 20l4-.8L20 7l-3-3L4.8 16 4 20ZM14 7l3 3" /></>,
    brush: <><path d="M14 13 20 4l-2-1-8 8M10 11l4 2M10 11c-2 0-3 2-3 4 0 2-1 3-3 3 2 2 7 3 9-1 1-2 1-3 1-4" /></>,
    up: <path d="m6 14 6-6 6 6" />,
    down: <path d="m6 10 6 6 6-6" />,
    visible: <><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></>,
    hidden: <><path d="M3 3l18 18M10.6 6.1A11 11 0 0 1 12 6c6.5 0 10 6 10 6a14 14 0 0 1-3 3.4M6.3 6.9A14 14 0 0 0 2 12s3.5 6 10 6c1 0 2-.2 2.8-.4" /><path d="M10 10a3 3 0 0 0 4 4" /></>,
    duplicate: <><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" /></>,
    delete: <><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5" /></>,
  }
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>
}

export function LibraryItem({ type, dispatch, disabled = false }: { type: BlockType; dispatch: Dispatch<CvAction>; disabled?: boolean }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `library:${type}`,
    data: { kind: 'library', blockType: type, title: blockLabels[type].title } satisfies DragSource,
    disabled,
  })
  return (
    <button className="library-item" type="button" ref={setNodeRef} {...attributes} {...listeners} disabled={disabled}
      style={{ opacity: isDragging ? 0.4 : undefined, touchAction: 'none' }}
      onClick={() => dispatch({ type: 'add', blockType: type })}>
      <span className="library-plus"><Icon name="plus" /></span>
      <span><strong>{blockLabels[type].title}</strong><span>{disabled ? 'Déjà sur la page' : blockLabels[type].description}</span></span>
    </button>
  )
}

function FloatingActions({ block, index, count, editing, buttonRef, pageRef, dispatch }: {
  block: Block; index: number; count: number; editing: boolean;
  buttonRef: RefObject<HTMLButtonElement | null>; pageRef: RefObject<HTMLDivElement | null>; dispatch: Dispatch<CvAction>
}) {
  const [position, setPosition] = useState<{ left: number; top: number; page: HTMLDivElement } | null>(null)
  const [styleOpen, setStyleOpen] = useState(false)

  useLayoutEffect(() => {
    const paddedSlots = new Set<HTMLElement>()
    function clearPadding() {
      for (const slot of paddedSlots) slot.style.paddingTop = ''
      paddedSlots.clear()
    }

    function updatePosition() {
      clearPadding()
      const selectedButton = buttonRef.current
      const rect = selectedButton?.getBoundingClientRect()
      const pageNode = pageRef.current
      const page = pageNode?.getBoundingClientRect()
      if (!rect || !page || !pageNode || !selectedButton) return
      const width = block.type === 'identity' ? 216 : 252
      const left = Math.max(0, Math.min(rect.left - page.left, page.width - width))
      const top = index === 0 ? rect.bottom - page.top + 4 : rect.top - page.top - 40
      const bar = { left: page.left + left, right: page.left + left + width, top: page.top + top, bottom: page.top + top + 36 }
      const selectedZone = selectedButton.closest('.page-zone')
      // Réserver aussi de l'espace dans une zone voisine si le menu y déborde.
      for (const zone of pageNode.querySelectorAll('.page-zone')) {
        if (zone === selectedZone) continue
        for (const slot of zone.querySelectorAll<HTMLElement>('.sortable-slot')) {
          const other = slot.querySelector('.page-block')?.getBoundingClientRect()
          if (other && other.left < bar.right && other.right > bar.left && other.top < bar.bottom && other.bottom > bar.top) {
            slot.style.paddingTop = `${Math.ceil(bar.bottom - other.top + 4)}px`
            paddedSlots.add(slot)
            break
          }
        }
      }
      setPosition({ left, top, page: pageNode })
    }
    updatePosition()
    window.addEventListener('resize', updatePosition)
    window.addEventListener('scroll', updatePosition, true)
    window.addEventListener('transitionend', updatePosition, true)
    const observer = new ResizeObserver(updatePosition)
    if (buttonRef.current) observer.observe(buttonRef.current)
    if (pageRef.current) observer.observe(pageRef.current)
    pageRef.current?.querySelectorAll('.page-zone').forEach((zone) => observer.observe(zone))
    const mutations = new MutationObserver(updatePosition)
    pageRef.current?.querySelectorAll('.page-block-wrap').forEach((item) => {
      mutations.observe(item, { attributes: true, attributeFilter: ['class', 'style'] })
    })
    return () => {
      window.removeEventListener('resize', updatePosition)
      window.removeEventListener('scroll', updatePosition, true)
      window.removeEventListener('transitionend', updatePosition, true)
      observer.disconnect()
      mutations.disconnect()
      clearPadding()
    }
  }, [buttonRef, pageRef, index, editing, block.type])

  if (!position) return null
  return createPortal(
    <div className="block-actions" lang="fr" role="group" aria-label={`Actions pour ${block.title}`} style={{ left: position.left, top: position.top }}>
      <button type="button" className="icon-button" aria-label="Modifier" title="Modifier" onClick={() => dispatch({ type: 'openEditor', blockId: block.id })}><Icon name="edit" /></button>
      <button type="button" className="icon-button" aria-label="Embellir" title="Embellir" aria-expanded={styleOpen} onClick={() => setStyleOpen(!styleOpen)}><Icon name="brush" /></button>
      <button type="button" className="icon-button" aria-label="Monter" title="Monter" disabled={index === 0} onClick={() => dispatch({ type: 'move', blockId: block.id, direction: 'up' })}><Icon name="up" /></button>
      <button type="button" className="icon-button" aria-label="Descendre" title="Descendre" disabled={index === count - 1} onClick={() => dispatch({ type: 'move', blockId: block.id, direction: 'down' })}><Icon name="down" /></button>
      <button type="button" className="icon-button" aria-label={block.visible ? 'Masquer' : 'Afficher'} title={block.visible ? 'Masquer' : 'Afficher'} onClick={() => dispatch({ type: 'toggleVisibility', blockId: block.id })}><Icon name={block.visible ? 'visible' : 'hidden'} /></button>
      {block.type !== 'identity' && <button type="button" className="icon-button" aria-label="Dupliquer" title="Dupliquer" onClick={() => dispatch({ type: 'duplicate', blockId: block.id })}><Icon name="duplicate" /></button>}
      <button type="button" className="icon-button" aria-label="Supprimer" title="Supprimer" onClick={() => {
        if (window.confirm(`Supprimer le bloc « ${block.title} » de ton CV ?`)) dispatch({ type: 'remove', blockId: block.id })
      }}><Icon name="delete" /></button>
      {styleOpen && <span className="style-bubble" role="status">Le style du bloc arrive en Phase 2</span>}
    </div>,
    position.page,
  )
}

function SortableBlock({ block, cv, index, count, selected, dragging, editing, selectedButtonRef, pageRef, dispatch }: {
  block: Block; cv: Cv; index: number; count: number; selected: boolean; dragging: boolean;
  editing: boolean; selectedButtonRef: RefObject<HTMLButtonElement | null>; pageRef: RefObject<HTMLDivElement | null>; dispatch: Dispatch<CvAction>
}) {
  const buttonRef = useRef<HTMLButtonElement>(null)
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: block.id,
    data: { kind: 'block', blockId: block.id, zone: block.zone, title: block.title } satisfies DragSource,
  })
  return (
    <div className={`page-block-wrap${selected && !dragging ? index === 0 ? ' menu-below' : ' menu-above' : ''}`} ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition: dragging ? transition : undefined, opacity: isDragging ? 0.3 : 1 }}>
      {selected && !dragging && <FloatingActions block={block} index={index} count={count} editing={editing} buttonRef={buttonRef} pageRef={pageRef} dispatch={dispatch} />}
      <div className={`page-block-shell${!block.visible ? ' muted' : ''}`}>
        <button type="button" ref={(node) => { buttonRef.current = node; if (selected) selectedButtonRef.current = node; setActivatorNodeRef(node) }}
          {...attributes} {...listeners} data-block-id={block.id} data-zone={block.zone}
          className={`page-block${selected ? ' selected' : ''}`}
          aria-label={`Bloc ${block.title}`} aria-describedby={`content-${block.id}`} aria-pressed={selected}
          onClick={() => dispatch({ type: 'select', blockId: block.id })}
          onDoubleClick={() => dispatch({ type: 'openEditor', blockId: block.id })} />
        <div className="page-block-content" id={`content-${block.id}`}><BlockContent block={block} cv={cv} /></div>
      </div>
    </div>
  )
}

export function PageZone({ zone, cv, selectedBlockId, selectedButtonRef, pageRef, editing, active, target, dispatch }: {
  zone: ZoneId; cv: Cv; selectedBlockId: string | null; selectedButtonRef: RefObject<HTMLButtonElement | null>;
  pageRef: RefObject<HTMLDivElement | null>; editing: boolean; active: DragSource | null; target: DropTarget | null; dispatch: Dispatch<CvAction>
}) {
  const blocks = cv.blocks.filter((block) => block.zone === zone)
  const { setNodeRef, isOver } = useDroppable({ id: `zone:${zone}`, data: { kind: 'zone', zone } })
  const activeId = active?.kind === 'block' ? active.blockId : null
  const remainingCount = blocks.filter((block) => block.id !== activeId).length
  return (
    <section ref={setNodeRef} className={`page-zone zone-${zone}${isOver ? ' zone-over' : ''}`} aria-label={zoneLabel(cv, zone)}>
      <div className="zone-content">
        {blocks.length === 0 && <p className="empty-zone" lang="fr">Glisse un bloc ici</p>}
        <SortableContext items={blocks.map((block) => block.id)} strategy={verticalListSortingStrategy}>
          {blocks.map((block, index) => {
            const slot = blocks.slice(0, index).filter((item) => item.id !== activeId).length
            const showIndicator = block.id !== activeId && target?.zone === zone && target.index === slot
            return (
              <div className="sortable-slot" key={block.id}>
                {showIndicator && <span className="drop-indicator" />}
                <SortableBlock block={block} cv={cv} index={index} count={blocks.length} selected={selectedBlockId === block.id} dragging={active !== null} editing={editing} selectedButtonRef={selectedButtonRef} pageRef={pageRef} dispatch={dispatch} />
              </div>
            )
          })}
          {target?.zone === zone && target.index === remainingCount && <span className="drop-indicator end" />}
        </SortableContext>
      </div>
      <span className="zone-label" lang="fr">{zoneLabel(cv, zone)}</span>
    </section>
  )
}

export function ZoneSeparator({ axis, cv, pageRef, dispatch }: {
  axis: 'columnSplit' | 'headerHeight'; cv: Cv; pageRef: RefObject<HTMLDivElement | null>; dispatch: Dispatch<CvAction>
}) {
  const [dragging, setDragging] = useState(false)
  const pointerId = useRef<number | null>(null)
  const vertical = axis === 'columnSplit'
  const value = cv.layout[axis]

  function changeValue(next: number) {
    dispatch({ type: 'setLayout', layout: { [axis]: next } })
  }

  function handlePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return
    event.stopPropagation()
    event.currentTarget.setPointerCapture(event.pointerId)
    pointerId.current = event.pointerId
    setDragging(true)
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (pointerId.current !== event.pointerId) return
    event.stopPropagation()
    const rect = pageRef.current?.getBoundingClientRect()
    if (!rect || rect.width === 0 || rect.height === 0) return
    const percent = vertical ? (event.clientX - rect.left) / rect.width : (event.clientY - rect.top) / rect.height
    changeValue(Math.round(percent * 100))
  }

  function handlePointerEnd(event: ReactPointerEvent<HTMLDivElement>) {
    if (pointerId.current !== event.pointerId) return
    event.stopPropagation()
    pointerId.current = null
    setDragging(false)
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId)
  }

  function handleKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    const increment = event.shiftKey ? 5 : 1
    let next: number
    if (event.key === 'Home') next = defaultLayout(cv.templateId)[axis]
    else if (event.key === (vertical ? 'ArrowLeft' : 'ArrowUp')) next = value - increment
    else if (event.key === (vertical ? 'ArrowRight' : 'ArrowDown')) next = value + increment
    else return
    event.preventDefault()
    event.stopPropagation()
    changeValue(next)
  }

  return (
    <div role="separator" tabIndex={0} aria-orientation={vertical ? 'vertical' : 'horizontal'}
      aria-label={vertical ? 'Largeur de la zone latérale' : 'Hauteur du bandeau'}
      aria-valuenow={value} aria-valuemin={vertical ? 20 : 12} aria-valuemax={vertical ? 80 : 40}
      aria-valuetext={`${value} %`}
      className={`zone-separator ${vertical ? 'vertical' : 'horizontal'}${dragging ? ' dragging' : ''}`}
      style={vertical
        ? { left: `${value}%`, top: cv.templateId === 'bandeau-deux-colonnes' ? `${cv.layout.headerHeight}%` : 0 }
        : { top: `${value}%` }}
      onPointerDown={handlePointerDown} onPointerMove={handlePointerMove} onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd} onLostPointerCapture={() => { pointerId.current = null; setDragging(false) }}
      onKeyDown={handleKeyDown} onDoubleClick={(event) => {
        event.stopPropagation()
        changeValue(defaultLayout(cv.templateId)[axis])
      }}>
      <span className="separator-mark" />
      {dragging && <span className="separator-value">{value} %</span>}
    </div>
  )
}

