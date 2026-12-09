import { useContext, useLayoutEffect, useRef, useState } from 'react'
import type { Dispatch, KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent, ReactNode, RefObject } from 'react'
import { createPortal } from 'react-dom'
import { useDraggable, useDroppable } from '@dnd-kit/core'
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { defaultLayout } from '../model/cv'
import { blockLabels } from '../model/labels'
import { pieceKey } from '../model/pagination'
import type { Piece } from '../model/pagination'
import { SheetScaleContext } from './sheetScale'
import type { Block, BlockType, Cv, ZoneId } from '../model/types'
import type { CvAction } from '../state/cvReducer'
import { zoneLabel } from './pageUtils'
import type { DragSource, DropTarget } from './pageUtils'
import { BlockContent } from './BlockContent'
import { zoneLabels } from '../model/labels'
import type { LayoutBand } from '../model/types'
import { templates } from '../model/templates'
import { bandBoxes } from '../model/pageMetrics'
import { BAND_MAX, BAND_MIN, COLUMN_MAX, COLUMN_MIN } from '../model/cv'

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

function FloatingActions({ block, index, count, below, editing, buttonRef, dispatch }: {
  block: Block; index: number; count: number; below: boolean; editing: boolean;
  buttonRef: RefObject<HTMLButtonElement | null>; dispatch: Dispatch<CvAction>
}) {
  const scale = useContext(SheetScaleContext)
  const [position, setPosition] = useState<{ left: number; top: number; page: HTMLElement } | null>(null)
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
      const pageNode = selectedButton?.closest<HTMLElement>('.page')
      const page = pageNode?.getBoundingClientRect()
      if (!rect || !page || !pageNode || !selectedButton) return
      // Les mesures du navigateur sont à l'écran (échelle appliquée) : on convertit en px réels de la feuille.
      const width = block.type === 'identity' ? 216 : 252
      const left = Math.max(0, Math.min(rect.left - page.left, page.width - width))
      const top = below ? rect.bottom - page.top + 4 : rect.top - page.top - 40
      const bar = { left: page.left + left, right: page.left + left + width, top: page.top + top, bottom: page.top + top + 36 }
      const selectedZone = selectedButton.closest('.page-zone')
      // Réserver aussi de l'espace dans une zone voisine si le menu y déborde.
      for (const zone of pageNode.querySelectorAll('.page-zone')) {
        if (zone === selectedZone) continue
        for (const slot of zone.querySelectorAll<HTMLElement>('.sortable-slot')) {
          const other = slot.querySelector('.page-block')?.getBoundingClientRect()
          if (other && other.left < bar.right && other.right > bar.left && other.top < bar.bottom && other.bottom > bar.top) {
            slot.style.paddingTop = `${Math.ceil((bar.bottom - other.top + 4) / scale)}px`
            paddedSlots.add(slot)
            break
          }
        }
      }
      setPosition({ left: left / scale, top: top / scale, page: pageNode })
    }
    updatePosition()
    window.addEventListener('resize', updatePosition)
    window.addEventListener('scroll', updatePosition, true)
    window.addEventListener('transitionend', updatePosition, true)
    const observer = new ResizeObserver(updatePosition)
    const pageNode = buttonRef.current?.closest<HTMLElement>('.page')
    if (buttonRef.current) observer.observe(buttonRef.current)
    if (pageNode) observer.observe(pageNode)
    pageNode?.querySelectorAll('.page-zone').forEach((zone) => observer.observe(zone))
    const mutations = new MutationObserver(updatePosition)
    pageNode?.querySelectorAll('.page-block-wrap').forEach((item) => {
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
  }, [buttonRef, index, below, editing, block.type, scale])

  if (!position) return null
  return createPortal(
    <div className="block-actions" lang="fr" role="group" aria-label={`Actions pour ${block.title}`} style={{ left: position.left, top: position.top, transform: `scale(${1 / scale})`, transformOrigin: 'top left' }}>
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

function SortableBlock({ block, cv, piece, index, count, below, selected, dragging, draggedBlockId, editing, selectedButtonRef, dispatch }: {
  block: Block; cv: Cv; piece: Piece; index: number; count: number; below: boolean; selected: boolean; dragging: boolean;
  draggedBlockId: string | null; editing: boolean; selectedButtonRef: RefObject<HTMLButtonElement | null>; dispatch: Dispatch<CvAction>
}) {
  const scale = useContext(SheetScaleContext)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const firstPiece = piece.from === 0
  const pieceId = pieceKey(piece)
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: pieceId,
    data: { kind: 'block', blockId: block.id, zone: block.zone, title: block.title } satisfies DragSource,
  })
  // Le déplacement calculé par dnd-kit est en px écran : on le ramène aux px réels de la feuille.
  const scaledTransform = transform ? { ...transform, x: transform.x / scale, y: transform.y / scale } : null
  const showMenu = selected && !dragging && firstPiece
  return (
    <div className={`page-block-wrap${showMenu ? below ? ' menu-below' : ' menu-above' : ''}`} ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(scaledTransform), transition: dragging ? transition : undefined, opacity: isDragging || draggedBlockId === block.id ? 0.3 : 1 }}>
      {showMenu && <FloatingActions block={block} index={index} count={count} below={below} editing={editing} buttonRef={buttonRef} dispatch={dispatch} />}
      <div className={`page-block-shell${!block.visible ? ' muted' : ''}`}>
        <button type="button" ref={(node) => { buttonRef.current = node; if (selected && firstPiece) selectedButtonRef.current = node; setActivatorNodeRef(node) }}
          {...attributes} {...listeners} data-block-id={block.id} data-zone={block.zone}
          className={`page-block${selected ? ' selected' : ''}`}
          aria-label={`Bloc ${block.title}${firstPiece ? '' : ' (suite)'}`} aria-describedby={`content-${pieceId}`} aria-pressed={selected}
          onClick={() => dispatch({ type: 'select', blockId: block.id })}
          onDoubleClick={() => dispatch({ type: 'openEditor', blockId: block.id })} />
        <div className={`page-block-content${firstPiece ? '' : ' continued'}`} id={`content-${pieceId}`}>
          <BlockContent block={block} cv={cv} part={{ from: piece.from, to: piece.to, title: piece.title }} />
        </div>
      </div>
    </div>
  )
}

export function PageZone({ zone, pageIndex, pieces, isLast, cv, selectedBlockId, selectedButtonRef, editing, active, target, dispatch }: {
  zone: ZoneId; pageIndex: number; pieces: Piece[]; isLast: boolean; cv: Cv; selectedBlockId: string | null;
  selectedButtonRef: RefObject<HTMLButtonElement | null>; editing: boolean; active: DragSource | null; target: DropTarget | null;
  dispatch: Dispatch<CvAction>
}) {
  const blocks = cv.blocks.filter((block) => block.zone === zone)
  const { setNodeRef, isOver } = useDroppable({ id: `zone:${zone}:${pageIndex}`, data: { kind: 'zone', zone } })
  const activeId = active?.kind === 'block' ? active.blockId : null
  const remainingCount = blocks.filter((block) => block.id !== activeId).length
  return (
    <section ref={setNodeRef} className={`page-zone zone-${zone}${isOver ? ' zone-over' : ''}`} aria-label={zoneLabel(cv, zone)}
      style={{ gridArea: zone }}>
      <div className="zone-content">
        {blocks.length === 0 && pageIndex === 0 && <p className="empty-zone" lang="fr">Glisse un bloc ici</p>}
        <SortableContext items={pieces.map(pieceKey)} strategy={verticalListSortingStrategy}>
          {pieces.map((piece, pieceIndex) => {
            const block = blocks.find((item) => item.id === piece.blockId)
            if (!block) return null
            const index = blocks.indexOf(block)
            const slot = blocks.slice(0, index).filter((item) => item.id !== activeId).length
            const showIndicator = piece.from === 0 && block.id !== activeId && target?.zone === zone && target.index === slot
            return (
              <div className="sortable-slot" key={pieceKey(piece)}>
                {showIndicator && <span className="drop-indicator" />}
                <SortableBlock block={block} cv={cv} piece={piece} index={index} count={blocks.length} below={pieceIndex === 0}
                  selected={selectedBlockId === block.id} dragging={active !== null} draggedBlockId={activeId} editing={editing}
                  selectedButtonRef={selectedButtonRef} dispatch={dispatch} />
              </div>
            )
          })}
          {isLast && target?.zone === zone && target.index === remainingCount && <span className="drop-indicator end" />}
        </SortableContext>
      </div>
      {!isLast && pieces.length > 0 && <span className="zone-continues" lang="fr">Suite en page {pageIndex + 2} ↓</span>}
      <span className="zone-label" lang={cv.language}>{zoneLabel(cv, zone)}</span>
    </section>
  )
}

export function ZoneSeparator({ axis, cv, minimum = 0, dispatch }: {
  axis: 'columnSplit' | LayoutBand; cv: Cv; minimum?: number; pageIndex?: number; dispatch: Dispatch<CvAction>
}) {
  const [dragging, setDragging] = useState(false)
  const pointerId = useRef<number | null>(null)
  const vertical = axis === 'columnSplit'
  const value = cv.layout[axis]
  const band = axis === 'headerHeight' ? 'header'
    : axis === 'topHeight' ? 'top'
      : axis === 'bottomHeight' ? 'bottom'
        : axis === 'footerHeight' ? 'footer' : null
  const template = templates[cv.templateId]
  const box = band ? bandBoxes(template, cv.layout)[band] : undefined
  // Les bandes du haut se règlent par leur bord bas, celles du bas par leur bord haut
  const fromTop = band === 'header' || band === 'top'
  const separatorTop = box ? (fromTop ? box.bottom : box.top) : 0
  // Avec une seule colonne et un bas coupé en deux, la ligne verticale ne règle que le bas
  const bottomBox = template.columns === 'one' && template.bottomSplit ? bandBoxes(template, cv.layout).bottom : undefined
  const columnsTop = bottomBox ? bottomBox.top : template.sideFullHeight ? 0
    : (template.banner ? cv.layout.headerHeight : 0) + (template.top ? cv.layout.topHeight : 0)
  const columnsBottom = bottomBox ? 100 - bottomBox.bottom : template.sideFullHeight ? 0
    : (template.bottom ? cv.layout.bottomHeight : 0) + (template.footer ? cv.layout.footerHeight : 0)

  function changeValue(next: number) {
    // Une bande ne descend jamais sous la hauteur de son contenu : la ligne s'arrête là
    if (!vertical) next = Math.max(minimum, next)
    if (next === value) return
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
    // Rapport entre deux mesures à l'écran : il ne dépend pas de l'échelle de la feuille.
    const rect = event.currentTarget.closest('.page')?.getBoundingClientRect()
    if (!rect || rect.width === 0 || rect.height === 0) return
    const percent = (vertical ? (event.clientX - rect.left) / rect.width : (event.clientY - rect.top) / rect.height) * 100
    const measured = vertical || !box ? percent : fromTop ? percent - box.top : box.bottom - percent
    changeValue(Math.round(measured))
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
    // La flèche déplace la ligne dans son sens : pour une bande du bas, monter la ligne l'agrandit
    else if (event.key === (vertical ? 'ArrowLeft' : 'ArrowUp')) next = fromTop || vertical ? value - increment : value + increment
    else if (event.key === (vertical ? 'ArrowRight' : 'ArrowDown')) next = fromTop || vertical ? value + increment : value - increment
    else return
    event.preventDefault()
    event.stopPropagation()
    changeValue(next)
  }

  return (
    <div role="separator" tabIndex={0} aria-orientation={vertical ? 'vertical' : 'horizontal'}
      aria-label={vertical ? (bottomBox ? 'Largeur du bas à gauche' : 'Largeur de la colonne') : band ? `Hauteur : ${zoneLabels[cv.language][band]}` : 'Hauteur'}
      aria-valuenow={Math.round(value)} aria-valuemin={vertical ? COLUMN_MIN : Math.max(BAND_MIN, minimum)} aria-valuemax={vertical ? COLUMN_MAX : BAND_MAX}
      aria-valuetext={`${Math.round(value)} %`}
      className={`zone-separator ${vertical ? 'vertical' : 'horizontal'}${dragging ? ' dragging' : ''}`}
      style={vertical
        ? { left: `${value}%`, top: `${columnsTop}%`, bottom: `${columnsBottom}%` }
        : { top: `${separatorTop}%`, left: `${box?.left ?? 0}%`, right: `${100 - (box?.right ?? 100)}%` }}
      onPointerDown={handlePointerDown} onPointerMove={handlePointerMove} onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd} onLostPointerCapture={() => { pointerId.current = null; setDragging(false) }}
      onKeyDown={handleKeyDown} onDoubleClick={(event) => {
        event.stopPropagation()
        changeValue(defaultLayout(cv.templateId)[axis])
      }}>
      <span className="separator-mark" />
      {dragging && <span className="separator-value">{Math.round(value)} %</span>}
    </div>
  )
}

