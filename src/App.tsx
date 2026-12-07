import { useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react'
import type { Dispatch, KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent, ReactNode, RefObject } from 'react'
import { createPortal } from 'react-dom'
import {
  DndContext, DragOverlay, KeyboardSensor, PointerSensor, closestCenter, pointerWithin,
  useDraggable, useDroppable, useSensor, useSensors,
} from '@dnd-kit/core'
import type { CollisionDetection, DragEndEvent, DragMoveEvent, DragStartEvent } from '@dnd-kit/core'
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { createExampleCv } from './model/example'
import { defaultLayout } from './model/cv'
import { blockLabels } from './model/labels'
import { templates } from './model/templates'
import type { Block, BlockType, Cv, ZoneId } from './model/types'
import { cvReducer } from './state/cvReducer'
import type { CvAction } from './state/cvReducer'
import './App.css'

type IconName = 'models' | 'blocks' | 'information' | 'layout' | 'photo' | 'plus' |
  'edit' | 'brush' | 'up' | 'down' | 'visible' | 'hidden' | 'duplicate' | 'delete'

function Icon({ name }: { name: IconName }) {
  const paths: Record<IconName, ReactNode> = {
    models: <><rect x="3" y="3" width="7" height="8" rx="1" /><rect x="14" y="3" width="7" height="8" rx="1" /><rect x="3" y="15" width="7" height="6" rx="1" /><rect x="14" y="15" width="7" height="6" rx="1" /></>,
    blocks: <><rect x="3" y="4" width="18" height="4" rx="1" /><rect x="3" y="10" width="18" height="4" rx="1" /><rect x="3" y="16" width="18" height="4" rx="1" /></>,
    information: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></>,
    layout: <><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M9 3v18M9 9h12" /></>,
    photo: <><rect x="3" y="5" width="18" height="15" rx="2" /><circle cx="12" cy="12" r="3" /><path d="M8 5l1-2h6l1 2" /></>,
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

type Panel = 'models' | 'blocks' | 'information' | 'layout' | 'photo'
type DragSource = { kind: 'library'; blockType: BlockType; title: string } |
  { kind: 'block'; blockId: string; zone: ZoneId; title: string }
type DropTarget = { zone: ZoneId; index: number }

const panels: { id: Panel; label: string; icon: IconName }[] = [
  { id: 'models', label: 'Modèles', icon: 'models' },
  { id: 'blocks', label: 'Blocs', icon: 'blocks' },
  { id: 'information', label: 'Informations', icon: 'information' },
  { id: 'layout', label: 'Mise en page', icon: 'layout' },
  { id: 'photo', label: 'Photo', icon: 'photo' },
]

function blockSummary(block: Block): string {
  if (block.type === 'identity') return 'nom et contact'
  if ('text' in block) return block.text.trim() ? 'texte' : 'texte vide'
  if ('items' in block) return `${block.items.length} élément${block.items.length === 1 ? '' : 's'}`
  return ''
}

function zoneLabel(cv: Cv, zoneId: ZoneId): string {
  if (zoneId === 'side') return 'Zone latérale'
  return templates[cv.templateId].zones.find((zone) => zone.id === zoneId)?.label ?? zoneId
}

function LibraryItem({ type, dispatch }: { type: BlockType; dispatch: Dispatch<CvAction> }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `library:${type}`,
    data: { kind: 'library', blockType: type, title: blockLabels[type].title } satisfies DragSource,
  })
  return (
    <button className="library-item" type="button" ref={setNodeRef} {...attributes} {...listeners}
      style={{ opacity: isDragging ? 0.4 : 1, touchAction: 'none' }}
      onClick={() => dispatch({ type: 'add', blockType: type })}>
      <span className="library-plus"><Icon name="plus" /></span>
      <span><strong>{blockLabels[type].title}</strong><span>{blockLabels[type].description}</span></span>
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
      const left = Math.max(0, Math.min(rect.left - page.left, page.width - 252))
      const top = index === 0 ? rect.bottom - page.top + 4 : rect.top - page.top - 40
      const bar = { left: page.left + left, right: page.left + left + 252, top: page.top + top, bottom: page.top + top + 36 }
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
  }, [buttonRef, pageRef, index, editing])

  if (!position) return null
  return createPortal(
    <div className="block-actions" role="group" aria-label={`Actions pour ${block.title}`} style={{ left: position.left, top: position.top }}>
      <button type="button" className="icon-button" aria-label="Modifier" title="Modifier" onClick={() => dispatch({ type: 'openEditor', blockId: block.id })}><Icon name="edit" /></button>
      <button type="button" className="icon-button" aria-label="Embellir" title="Embellir" aria-expanded={styleOpen} onClick={() => setStyleOpen(!styleOpen)}><Icon name="brush" /></button>
      <button type="button" className="icon-button" aria-label="Monter" title="Monter" disabled={index === 0} onClick={() => dispatch({ type: 'move', blockId: block.id, direction: 'up' })}><Icon name="up" /></button>
      <button type="button" className="icon-button" aria-label="Descendre" title="Descendre" disabled={index === count - 1} onClick={() => dispatch({ type: 'move', blockId: block.id, direction: 'down' })}><Icon name="down" /></button>
      <button type="button" className="icon-button" aria-label={block.visible ? 'Masquer' : 'Afficher'} title={block.visible ? 'Masquer' : 'Afficher'} onClick={() => dispatch({ type: 'toggleVisibility', blockId: block.id })}><Icon name={block.visible ? 'visible' : 'hidden'} /></button>
      <button type="button" className="icon-button" aria-label="Dupliquer" title="Dupliquer" onClick={() => dispatch({ type: 'duplicate', blockId: block.id })}><Icon name="duplicate" /></button>
      <button type="button" className="icon-button" aria-label="Supprimer" title="Supprimer" onClick={() => {
        if (window.confirm(`Supprimer le bloc « ${block.title} » de ton CV ?`)) dispatch({ type: 'remove', blockId: block.id })
      }}><Icon name="delete" /></button>
      {styleOpen && <span className="style-bubble" role="status">Le style du bloc arrive en Phase 2</span>}
    </div>,
    position.page,
  )
}

function SortableBlock({ block, index, count, selected, dragging, editing, selectedButtonRef, pageRef, dispatch }: {
  block: Block; index: number; count: number; selected: boolean; dragging: boolean;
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
      <button type="button" ref={(node) => { buttonRef.current = node; if (selected) selectedButtonRef.current = node; setActivatorNodeRef(node) }}
        {...attributes} {...listeners} data-block-id={block.id} data-zone={block.zone}
        className={`page-block${selected ? ' selected' : ''}${!block.visible ? ' muted' : ''}`}
        aria-pressed={selected}
        onClick={() => dispatch({ type: 'select', blockId: block.id })}
        onDoubleClick={() => dispatch({ type: 'openEditor', blockId: block.id })}>
        <strong>{block.title}</strong>
        <span>{blockSummary(block)}{!block.visible && ' · masqué'}</span>
      </button>
    </div>
  )
}

function PageZone({ zone, cv, selectedBlockId, selectedButtonRef, pageRef, editing, active, target, dispatch }: {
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
        {blocks.length === 0 && <p className="empty-zone">Zone vide : ajoute un bloc depuis la bibliothèque</p>}
        <SortableContext items={blocks.map((block) => block.id)} strategy={verticalListSortingStrategy}>
          {blocks.map((block, index) => {
            const slot = blocks.slice(0, index).filter((item) => item.id !== activeId).length
            const showIndicator = block.id !== activeId && target?.zone === zone && target.index === slot
            return (
              <div className="sortable-slot" key={block.id}>
                {showIndicator && <span className="drop-indicator" />}
                <SortableBlock block={block} index={index} count={blocks.length} selected={selectedBlockId === block.id} dragging={active !== null} editing={editing} selectedButtonRef={selectedButtonRef} pageRef={pageRef} dispatch={dispatch} />
              </div>
            )
          })}
          {target?.zone === zone && target.index === remainingCount && <span className="drop-indicator end" />}
        </SortableContext>
      </div>
      <span className="zone-label">{zoneLabel(cv, zone)}</span>
    </section>
  )
}

const collisionDetection: CollisionDetection = (args) => {
  const pointer = pointerWithin(args)
  if (args.pointerCoordinates && pointer.length === 0) return []
  const collisions = args.pointerCoordinates ? pointer : closestCenter(args)
  const blocks = collisions.filter((collision) => collision.data?.droppableContainer.data.current?.kind === 'block')
  return blocks.length ? blocks : collisions
}

function dropTarget(event: DragMoveEvent | DragEndEvent, cv: Cv): DropTarget | null {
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

function ZoneSeparator({ axis, cv, pageRef, dispatch }: {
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

function App() {
  const [{ cv, selectedBlockId, editingBlockId }, dispatchCv] = useReducer(
    cvReducer, undefined, () => ({ cv: createExampleCv(), selectedBlockId: null, editingBlockId: null }),
  )
  const [panel, setPanel] = useState<Panel>('blocks')
  const [active, setActive] = useState<DragSource | null>(null)
  const [target, setTarget] = useState<DropTarget | null>(null)
  const [draft, setDraft] = useState<Block | null>(null)
  const [saved, setSaved] = useState(false)
  const savedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const pageRef = useRef<HTMLDivElement>(null)
  const selectedButtonRef = useRef<HTMLButtonElement>(null)
  const closeEditorRef = useRef<HTMLButtonElement>(null)
  const previousEditingRef = useRef<string | null>(null)
  const template = templates[cv.templateId]
  const editingBlock = cv.blocks.find((block) => block.id === editingBlockId)
  const dirty = Boolean(draft && editingBlock && (draft.title !== editingBlock.title || draft.visible !== editingBlock.visible))
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
      keyboardCodes: { start: ['Space'], cancel: ['Escape'], end: ['Space', 'Enter', 'Tab'] },
    }),
  )

  function dispatch(action: CvAction) {
    const closesEditor = Boolean(editingBlockId) && (
      action.type === 'closeEditor' || action.type === 'add' || action.type === 'addAt' ||
      action.type === 'remove' || action.type === 'duplicate' || action.type === 'toggleOpen' ||
      (action.type === 'select' && action.blockId !== editingBlockId) ||
      (action.type === 'openEditor' && action.blockId !== editingBlockId) ||
      (action.type === 'moveTo' && action.blockId !== editingBlockId) ||
      (action.type === 'toggleVisibility' && action.blockId === editingBlockId)
    )
    if (closesEditor) {
      if (dirty && !window.confirm('Fermer sans enregistrer ?')) return
      if (action.type === 'toggleVisibility') dispatchCv({ type: 'closeEditor' })
      setDraft(null)
      setSaved(false)
    }
    if (action.type === 'openEditor') {
      if (action.blockId === editingBlockId) return
      const block = cv.blocks.find((item) => item.id === action.blockId)
      if (!block) throw new Error(`Bloc introuvable : ${action.blockId}`)
      setDraft(structuredClone(block))
      setSaved(false)
    }
    dispatchCv(action)
  }

  function saveDraft() {
    if (!dirty || !draft || !editingBlock) return
    dispatchCv({ type: 'update', block: { ...editingBlock, title: draft.title, visible: draft.visible } })
    setSaved(true)
    if (savedTimerRef.current) clearTimeout(savedTimerRef.current)
    savedTimerRef.current = setTimeout(() => setSaved(false), 2000)
  }

  useEffect(() => () => {
    if (savedTimerRef.current) clearTimeout(savedTimerRef.current)
  }, [])

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape' || active) return
      if (editingBlockId) dispatch({ type: 'closeEditor' })
      else dispatch({ type: 'select', blockId: null })
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  })

  useEffect(() => {
    if (selectedBlockId) selectedButtonRef.current?.focus()
  }, [selectedBlockId])

  useEffect(() => {
    if (editingBlockId) closeEditorRef.current?.focus({ preventScroll: true })
    else if (previousEditingRef.current && selectedBlockId) selectedButtonRef.current?.focus()
    previousEditingRef.current = editingBlockId
  }, [editingBlockId, selectedBlockId])

  function handleDragStart(event: DragStartEvent) {
    setActive(event.active.data.current as DragSource)
    setTarget(null)
  }

  function handleDragMove(event: DragMoveEvent) {
    setTarget(dropTarget(event, cv))
  }

  function handleDragEnd(event: DragEndEvent) {
    const destination = dropTarget(event, cv)
    const source = event.active.data.current as DragSource | undefined
    if (destination && source) {
      if (source.kind === 'library') dispatch({ type: 'addAt', blockType: source.blockType, ...destination })
      else dispatch({ type: 'moveTo', blockId: source.blockId, ...destination })
    }
    setActive(null)
    setTarget(null)
  }

  return (
    <DndContext sensors={sensors} collisionDetection={collisionDetection} onDragStart={handleDragStart}
      onDragMove={handleDragMove} onDragOver={handleDragMove} onDragEnd={handleDragEnd}
      onDragCancel={() => { setActive(null); setTarget(null) }}
      accessibility={{
        screenReaderInstructions: { draggable: 'Appuie sur Espace pour commencer à déplacer. Utilise les flèches pour choisir une position, Espace pour déposer ou Échap pour annuler. Entrée ajoute un bloc de la bibliothèque.' },
        announcements: {
          onDragStart: ({ active: item }) => `Déplacement de ${(item.data.current as DragSource | undefined)?.title ?? 'bloc'} commencé.`,
          onDragOver: ({ over }) => over ? `Au-dessus de ${zoneLabel(cv, over.data.current?.zone as ZoneId)}.` : 'En dehors des zones du CV.',
          onDragEnd: ({ over }) => over ? 'Bloc déposé dans le CV.' : 'Déplacement annulé : aucune zone sélectionnée.',
          onDragCancel: () => 'Déplacement annulé.',
        },
      }}>
      <div className="app">
        <header className="app-header">
          <div className="brand"><strong>Vitae Libre</strong><span>{cv.name}</span></div>
          <div className="header-actions">
            <span className="unsaved">Modifications non enregistrées (sauvegarde à venir)</span>
            <span className="future-action"><button type="button" disabled>Importer</button><small>Phase 2</small></span>
            <span className="future-action"><button type="button" disabled>Exporter</button><small>Phase 2</small></span>
          </div>
        </header>
        <div className="workspace">
          <nav className="toolbar" aria-label="Outils de l’éditeur">
            {panels.map((item) => (
              <button key={item.id} type="button" className={`toolbar-button${panel === item.id ? ' active' : ''}`}
                aria-current={panel === item.id ? 'page' : undefined} onClick={() => setPanel(item.id)}>
                <Icon name={item.icon} /><span>{item.label}</span>
              </button>
            ))}
          </nav>
          <section className="editor-panel" aria-label={panel === 'blocks' ? 'Bibliothèque de blocs' : panels.find((item) => item.id === panel)?.label}>
            {panel === 'blocks' ? (
              <div className="library">
                <h1>Bibliothèque de blocs</h1>
                <p>Glisse un bloc dans une zone de la page. Tu peux aussi cliquer pour l'ajouter à sa place habituelle.</p>
                <div className="library-list">
                  {(Object.keys(blockLabels) as BlockType[]).map((type) => <LibraryItem key={type} type={type} dispatch={dispatch} />)}
                </div>
              </div>
            ) : (
              <div className="coming-soon">
                <h1>{panels.find((item) => item.id === panel)?.label}</h1>
                <p>Arrive bientôt · {panel === 'information' ? 'étape 3' : 'Phase 2'}</p>
              </div>
            )}
          </section>
          <main className="preview-area">
            <div className="preview-container">
              <p className="preview-heading">Aperçu A4 · modèle {template.name}</p>
              <div className={`page page-${cv.templateId}`} ref={pageRef}
                style={{
                  gridTemplateColumns: cv.templateId === 'une-colonne' ? '100%' : `${cv.layout.columnSplit}% ${100 - cv.layout.columnSplit}%`,
                  gridTemplateRows: cv.templateId === 'une-colonne' || cv.templateId === 'bandeau-deux-colonnes'
                    ? `${cv.layout.headerHeight}% ${100 - cv.layout.headerHeight}%` : 'minmax(0, 1fr)',
                }}
                onClick={(event) => {
                  if (event.target instanceof Element && !event.target.closest('button, [role="separator"]')) dispatch({ type: 'select', blockId: null })
                }}>
                {template.zones.map((zone) => <PageZone key={zone.id} zone={zone.id} cv={cv} selectedBlockId={selectedBlockId} selectedButtonRef={selectedButtonRef} pageRef={pageRef} editing={!!editingBlock} active={active} target={target} dispatch={dispatch} />)}
                {cv.templateId !== 'une-colonne' && <ZoneSeparator axis="columnSplit" cv={cv} pageRef={pageRef} dispatch={dispatch} />}
                {(cv.templateId === 'une-colonne' || cv.templateId === 'bandeau-deux-colonnes') && <ZoneSeparator axis="headerHeight" cv={cv} pageRef={pageRef} dispatch={dispatch} />}
              </div>
            </div>
          </main>
        {editingBlock && draft && (
          <aside className="editing-panel" aria-label={`Modifier : ${editingBlock.title}`}
            onKeyDown={(event) => {
              if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
                event.preventDefault()
                saveDraft()
              }
            }}>
            <div className="editing-header">
              <h2>Modifier : {editingBlock.title}</h2>
              <button type="button" className="icon-button close-editor" aria-label="Fermer" ref={closeEditorRef} onClick={() => dispatch({ type: 'closeEditor' })}>✕</button>
            </div>
            <form className="editing-form" onSubmit={(event) => { event.preventDefault(); saveDraft() }}>
              <div className="editing-fields">
                <p>{zoneLabel(cv, editingBlock.zone)}</p>
                <label htmlFor="block-title">Titre du bloc</label>
                <input id="block-title" type="text" value={draft.title} onChange={(event) => {
                  setDraft({ ...draft, title: event.target.value })
                  setSaved(false)
                }} />
                <label className="visibility-field">
                  <input type="checkbox" checked={draft.visible} onChange={(event) => {
                    setDraft({ ...draft, visible: event.target.checked })
                    setSaved(false)
                  }} />
                  Afficher ce bloc sur le CV
                </label>
                <p>Le formulaire complet de ce bloc arrive à l’étape 3</p>
              </div>
              <div className="editing-footer">
                <span className="saved-message" role="status">{saved ? 'Enregistré' : ''}</span>
                <button type="button" className="cancel-editor" onClick={() => dispatch({ type: 'closeEditor' })}>Annuler</button>
                <button type="submit" className="save-editor" disabled={!dirty}>Enregistrer</button>
              </div>
            </form>
          </aside>
        )}
        </div>
      </div>
      <DragOverlay dropAnimation={null}>
        {active && <div className="drag-overlay">{active.title}</div>}
      </DragOverlay>
    </DndContext>
  )
}

export default App
