import { lazy, Suspense } from 'react'
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors } from '@dnd-kit/core'
import type { DragEndEvent } from '@dnd-kit/core'
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { formatPeriod } from '../model/dates'
import type { Basics, Block, CvLanguage, EducationItem, ExperienceItem, ReferenceItem, SimpleItem } from '../model/types'
import type { CvAction } from '../state/cvReducer'
import { BasicsForm } from './BasicsForm'
import { invalidPeriod } from './dateValidation'
import { MonthPicker } from './MonthPicker'

const RichTextEditor = lazy(() => import('./RichTextEditor').then((module) => ({ default: module.RichTextEditor })))

type Item = ExperienceItem | EducationItem | SimpleItem | ReferenceItem
export type ItemAction = Extract<CvAction, { type: 'addItem' | 'updateItem' | 'removeItem' | 'duplicateItem' | 'moveItem' }>

function TextField({ label, value, onChange, placeholder, autoFocus = false }: {
  label: string; value: string; onChange: (value: string) => void; placeholder?: string; autoFocus?: boolean
}) {
  return <label className="form-field">
    {label}
    <input type="text" value={value} autoFocus={autoFocus} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} />
  </label>
}

function itemName(item: Item): string {
  if ('position' in item) return item.position
  if ('degree' in item) return item.degree
  return item.name
}

function itemDetails(item: Item, language: CvLanguage): string {
  if ('position' in item) return [item.organization, formatPeriod(item.startDate, item.endDate, item.current, language)].filter(Boolean).join(' · ')
  if ('degree' in item) return [item.institution, formatPeriod(item.startDate, item.endDate, false, language)].filter(Boolean).join(' · ')
  return ''
}

function ItemFields({ item, language, onChange, autoFocus }: { item: Item; language: CvLanguage; onChange: (item: Item) => void; autoFocus: boolean }) {
  return (
    <div className="item-fields">
      {'position' in item && <>
        <TextField label="Poste" value={item.position} autoFocus={autoFocus} onChange={(position) => onChange({ ...item, position })} />
        <TextField label="Employeur ou structure" value={item.organization} onChange={(organization) => onChange({ ...item, organization })} />
      </>}
      {'degree' in item && <>
        <TextField label="Diplôme ou certificat" value={item.degree} autoFocus={autoFocus} onChange={(degree) => onChange({ ...item, degree })} />
        <TextField label="Établissement" value={item.institution} onChange={(institution) => onChange({ ...item, institution })} />
      </>}
      {'name' in item && <TextField label="Nom" value={item.name} autoFocus={autoFocus} onChange={(name) => onChange({ ...item, name })} />}
      {'location' in item && <>
        <TextField label="Lieu" value={item.location} onChange={(location) => onChange({ ...item, location })} />
        <div className="date-fields">
          <MonthPicker label="Début" language={language} value={item.startDate} onChange={(startDate) => onChange({ ...item, startDate })} />
          {'current' in item && item.current
            ? <div className="month-field"><span className="month-label">Fin</span><span className="month-today">Aujourd'hui</span></div>
            : <MonthPicker label="Fin" language={language} value={item.endDate} onChange={(endDate) => onChange({ ...item, endDate })} />}
        </div>
        {'current' in item && <label className="check-field">
          <input type="checkbox" checked={item.current} onChange={(event) => onChange({ ...item, current: event.target.checked })} />
          En cours
        </label>}
        {invalidPeriod(item) && <p className="date-error" role="alert">La fin doit être après le début.</p>}
      </>}
      {'level' in item && <TextField label="Niveau" value={item.level} placeholder="Courant, Avancé…" onChange={(level) => onChange({ ...item, level })} />}
      {'role' in item && <>
        <TextField label="Fonction" value={item.role} onChange={(role) => onChange({ ...item, role })} />
        <TextField label="Contact" value={item.contact} onChange={(contact) => onChange({ ...item, contact })} />
      </>}
      <Suspense fallback={<p>Chargement de l’éditeur…</p>}>
        <RichTextEditor label="Description" value={item.description} onChange={(description) => onChange({ ...item, description })} />
      </Suspense>
    </div>
  )
}

function SortableItem({ item, language, index, count, blockId, expanded, autoFocus, onOpen, onItemAction }: {
  item: Item; language: CvLanguage; index: number; count: number; blockId: string; expanded: boolean; autoFocus: boolean
  onOpen: () => void; onItemAction: (action: ItemAction) => string | undefined
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: item.id })
  const name = itemName(item).trim() || 'Nouvel élément'
  const details = itemDetails(item, language)
  return (
    <div className="item-card" ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? .4 : 1 }}>
      <div className="item-header">
        <button type="button" className="item-action item-handle" ref={setActivatorNodeRef} {...attributes} {...listeners}
          aria-label={`Déplacer ${name}`} title="Déplacer">⠿</button>
        <button type="button" className="item-toggle" aria-expanded={expanded} onClick={onOpen}>
          <strong>{name}</strong>{details && <span>{details}</span>}
        </button>
        <button type="button" className="item-action" aria-label={`Monter ${name}`} disabled={index === 0} onClick={() => onItemAction({ type: 'moveItem', blockId, itemId: item.id, direction: 'up' })}>↑</button>
        <button type="button" className="item-action" aria-label={`Descendre ${name}`} disabled={index === count - 1} onClick={() => onItemAction({ type: 'moveItem', blockId, itemId: item.id, direction: 'down' })}>↓</button>
        <button type="button" className="item-action" aria-label={`Dupliquer ${name}`} onClick={() => onItemAction({ type: 'duplicateItem', blockId, itemId: item.id })}>⧉</button>
        <button type="button" className="item-action" aria-label={`Supprimer ${name}`} onClick={() => {
          if (window.confirm(`Supprimer l'élément « ${name} » ?`)) onItemAction({ type: 'removeItem', blockId, itemId: item.id })
        }}>✕</button>
      </div>
      {expanded && <ItemFields item={item} language={language} autoFocus={autoFocus} onChange={(updated) => onItemAction({ type: 'updateItem', blockId, item: updated })} />}
    </div>
  )
}

export function BlockForm({ block, basics, language, openItemId, focusItemId, onOpenItem, onBlockChange, onBasicsChange, onItemAction, onReorder }: {
  block: Block; basics: Basics; language: CvLanguage; openItemId: string | null; focusItemId: string | null; onOpenItem: (id: string | null) => void
  onBlockChange: (block: Block) => void; onBasicsChange: (partial: Partial<Basics>) => void
  onItemAction: (action: ItemAction) => string | undefined; onReorder: (itemId: string, toIndex: number) => void
}) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }))

  if (block.type === 'identity') return <BasicsForm basics={basics} language={language} onChange={onBasicsChange} />
  if ('text' in block) return <Suspense fallback={<p>Chargement de l’éditeur…</p>}>
    <RichTextEditor label="Texte" value={block.text} onChange={(text) => onBlockChange({ ...block, text })} />
  </Suspense>

  function dragEnd(event: DragEndEvent) {
    if (!event.over || event.active.id === event.over.id || !('items' in block)) return
    const index = block.items.findIndex((item) => item.id === event.over?.id)
    if (index >= 0) onReorder(String(event.active.id), index)
  }

  return (
    <div className="item-list">
      {block.type === 'references' && <p>Demande toujours l'accord de la personne avant de la citer.</p>}
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={dragEnd} accessibility={{
        screenReaderInstructions: { draggable: 'Espace pour déplacer, flèches pour choisir la position, Espace pour déposer, Échap pour annuler.' },
        announcements: {
          onDragStart: () => 'Déplacement de l’élément commencé.',
          onDragOver: () => 'Position de l’élément modifiée.',
          onDragEnd: () => 'Élément déplacé.',
          onDragCancel: () => 'Déplacement annulé.',
        },
      }}>
        <SortableContext items={block.items.map((item) => item.id)} strategy={verticalListSortingStrategy}>
          {block.items.map((item, index) => <SortableItem key={item.id} item={item} language={language} index={index} count={block.items.length} blockId={block.id}
            expanded={openItemId === item.id} autoFocus={focusItemId === item.id} onOpen={() => onOpenItem(openItemId === item.id ? null : item.id)}
            onItemAction={onItemAction} />)}
        </SortableContext>
      </DndContext>
    </div>
  )
}
