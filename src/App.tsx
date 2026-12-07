import { useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react'
import type { Dispatch, ReactNode, RefObject } from 'react'
import { createPortal } from 'react-dom'
import {
  DndContext, DragOverlay, KeyboardSensor, PointerSensor, closestCenter, pointerWithin,
  useDraggable, useDroppable, useSensor, useSensors,
} from '@dnd-kit/core'
import type { CollisionDetection, DragEndEvent, DragMoveEvent, DragStartEvent } from '@dnd-kit/core'
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { createExampleCv } from './model/example'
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

function FloatingActions({ block, index, count, editing, buttonRef, dispatch }: {
  block: Block; index: number; count: number; editing: boolean; buttonRef: RefObject<HTMLButtonElement | null>; dispatch: Dispatch<CvAction>
}) {
  const [position, setPosition] = useState<{ left: number; top: number } | null>(null)
  const [styleOpen, setStyleOpen] = useState(false)

  useLayoutEffect(() => {
    function updatePosition() {
      const rect = buttonRef.current?.getBoundingClientRect()
      if (rect) setPosition({ left: Math.max(0, Math.min(rect.left, window.innerWidth - 252)), top: Math.max(0, rect.top - 38) })
    }
    updatePosition()
    window.addEventListener('resize', updatePosition)
    window.addEventListener('scroll', updatePosition, true)
    const observer = new ResizeObserver(updatePosition)
    if (buttonRef.current) observer.observe(buttonRef.current)
    return () => {
      window.removeEventListener('resize', updatePosition)
      window.removeEventListener('scroll', updatePosition, true)
      observer.disconnect()
    }
  }, [buttonRef, index, editing])

  if (!position) return null
  return createPortal(
    <div className="block-actions" role="group" aria-label={`Actions pour ${block.title}`} style={position}>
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
    document.body,
  )
}

function SortableBlock({ block, index, count, selected, dragging, editing, selectedButtonRef, dispatch }: {
  block: Block; index: number; count: number; selected: boolean; dragging: boolean;
  editing: boolean; selectedButtonRef: RefObject<HTMLButtonElement | null>; dispatch: Dispatch<CvAction>
}) {
  const buttonRef = useRef<HTMLButtonElement>(null)
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: block.id,
    data: { kind: 'block', blockId: block.id, zone: block.zone, title: block.title } satisfies DragSource,
  })
  return (
    <div className="page-block-wrap" ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.3 : 1 }}>
      {selected && !dragging && <FloatingActions block={block} index={index} count={count} editing={editing} buttonRef={buttonRef} dispatch={dispatch} />}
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

function PageZone({ zone, cv, selectedBlockId, selectedButtonRef, editing, active, target, dispatch }: {
  zone: ZoneId; cv: Cv; selectedBlockId: string | null; selectedButtonRef: RefObject<HTMLButtonElement | null>;
  editing: boolean; active: DragSource | null; target: DropTarget | null; dispatch: Dispatch<CvAction>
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
                <SortableBlock block={block} index={index} count={blocks.length} selected={selectedBlockId === block.id} dragging={active !== null} editing={editing} selectedButtonRef={selectedButtonRef} dispatch={dispatch} />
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

function App() {
  const [{ cv, selectedBlockId, editingBlockId }, dispatch] = useReducer(
    cvReducer, undefined, () => ({ cv: createExampleCv(), selectedBlockId: null, editingBlockId: null }),
  )
  const [panel, setPanel] = useState<Panel>('blocks')
  const [active, setActive] = useState<DragSource | null>(null)
  const [target, setTarget] = useState<DropTarget | null>(null)
  const selectedButtonRef = useRef<HTMLButtonElement>(null)
  const closeEditorRef = useRef<HTMLButtonElement>(null)
  const previousEditingRef = useRef<string | null>(null)
  const template = templates[cv.templateId]
  const editingBlock = cv.blocks.find((block) => block.id === editingBlockId)
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
      keyboardCodes: { start: ['Space'], cancel: ['Escape'], end: ['Space', 'Enter', 'Tab'] },
    }),
  )

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape' || active) return
      if (editingBlockId) dispatch({ type: 'closeEditor' })
      else dispatch({ type: 'select', blockId: null })
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [active, editingBlockId])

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
          <main className={`preview-area${editingBlock ? ' editing' : ''}`}>
            <div className="preview-container">
              <p className="preview-heading">Aperçu A4 · modèle {template.name}</p>
              <div className={`page page-${cv.templateId}`} onClick={(event) => {
                if (event.target instanceof Element && !event.target.closest('button')) dispatch({ type: 'select', blockId: null })
              }}>
                {template.zones.map((zone) => <PageZone key={zone.id} zone={zone.id} cv={cv} selectedBlockId={selectedBlockId} selectedButtonRef={selectedButtonRef} editing={!!editingBlock} active={active} target={target} dispatch={dispatch} />)}
              </div>
            </div>
          </main>
        </div>
        {editingBlock && (
          <aside className="editing-panel" aria-label={`Modifier : ${editingBlock.title}`}>
            <h2>Modifier : {editingBlock.title}</h2>
            <p>{zoneLabel(cv, editingBlock.zone)}</p>
            <p>Le formulaire de ce bloc arrive à l’étape 3</p>
            <button type="button" className="close-editor" ref={closeEditorRef} onClick={() => dispatch({ type: 'closeEditor' })}>Fermer</button>
          </aside>
        )}
      </div>
      <DragOverlay dropAnimation={null}>
        {active && <div className="drag-overlay">{active.title}</div>}
      </DragOverlay>
    </DndContext>
  )
}

export default App
