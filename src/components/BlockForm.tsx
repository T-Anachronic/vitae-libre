import { useState } from 'react'
import type { Basics, Block, EducationItem, ExperienceItem, ReferenceItem, SimpleItem } from '../model/types'
import type { CvAction } from '../state/cvReducer'
import { BasicsForm } from './BasicsForm'

type Item = ExperienceItem | EducationItem | SimpleItem | ReferenceItem
type ItemAction = Extract<CvAction, { type: 'addItem' | 'updateItem' | 'removeItem' | 'moveItem' }>

function TextField({ label, value, onChange, multiline = false, placeholder, disabled = false }: {
  label: string; value: string; onChange: (value: string) => void; multiline?: boolean; placeholder?: string; disabled?: boolean
}) {
  return (
    <label className="form-field">
      {label}
      {multiline
        ? <textarea value={value} onChange={(event) => onChange(event.target.value)} />
        : <input type="text" value={value} disabled={disabled} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} />}
    </label>
  )
}

function itemName(item: Item): string {
  if ('position' in item) return item.position
  if ('degree' in item) return item.degree
  return item.name
}

function ItemFields({ item, onChange }: { item: Item; onChange: (item: Item) => void }) {
  return (
    <div className="item-fields">
      {'position' in item && <>
        <TextField label="Poste" value={item.position} onChange={(position) => onChange({ ...item, position })} />
        <TextField label="Employeur ou structure" value={item.organization} onChange={(organization) => onChange({ ...item, organization })} />
      </>}
      {'degree' in item && <>
        <TextField label="Diplôme ou certificat" value={item.degree} onChange={(degree) => onChange({ ...item, degree })} />
        <TextField label="Établissement" value={item.institution} onChange={(institution) => onChange({ ...item, institution })} />
      </>}
      {'name' in item && <TextField label="Nom" value={item.name} onChange={(name) => onChange({ ...item, name })} />}
      {'location' in item && <>
        <TextField label="Lieu" value={item.location} onChange={(location) => onChange({ ...item, location })} />
        <TextField label="Début" value={item.startDate} placeholder="03/2022" onChange={(startDate) => onChange({ ...item, startDate })} />
        <TextField label="Fin" value={item.endDate} placeholder="03/2022" disabled={'current' in item && item.current} onChange={(endDate) => onChange({ ...item, endDate })} />
      </>}
      {'current' in item && <label className="check-field">
        <input type="checkbox" checked={item.current} onChange={(event) => onChange({ ...item, current: event.target.checked })} />
        En cours
      </label>}
      {'level' in item && <TextField label="Niveau" value={item.level} placeholder="Courant, Avancé…" onChange={(level) => onChange({ ...item, level })} />}
      {'role' in item && <>
        <TextField label="Fonction" value={item.role} onChange={(role) => onChange({ ...item, role })} />
        <TextField label="Contact" value={item.contact} onChange={(contact) => onChange({ ...item, contact })} />
      </>}
      <TextField label="Description" value={item.description} multiline onChange={(description) => onChange({ ...item, description })} />
    </div>
  )
}

export function BlockForm({ block, basics, onBlockChange, onBasicsChange, onItemAction }: {
  block: Block; basics: Basics; onBlockChange: (block: Block) => void
  onBasicsChange: (partial: Partial<Basics>) => void; onItemAction: (action: ItemAction) => string | undefined
}) {
  const [openItemId, setOpenItemId] = useState<string | null>(null)

  if (block.type === 'identity') return <BasicsForm basics={basics} onChange={onBasicsChange} />
  if ('text' in block) return <TextField label="Texte" value={block.text} multiline onChange={(text) => onBlockChange({ ...block, text })} />

  return (
    <div className="item-list">
      {block.type === 'references' && <p>Demande toujours l'accord de la personne avant de la citer.</p>}
      {block.items.map((item, index) => {
        const name = itemName(item).trim() || 'Nouvel élément'
        return (
          <div className="item-card" key={item.id}>
            <div className="item-header">
              <button type="button" className="item-toggle" aria-expanded={openItemId === item.id} onClick={() => setOpenItemId(openItemId === item.id ? null : item.id)}>
                {name}
              </button>
              <button type="button" className="item-action" aria-label={`Monter ${name}`} disabled={index === 0} onClick={() => onItemAction({ type: 'moveItem', blockId: block.id, itemId: item.id, direction: 'up' })}>↑</button>
              <button type="button" className="item-action" aria-label={`Descendre ${name}`} disabled={index === block.items.length - 1} onClick={() => onItemAction({ type: 'moveItem', blockId: block.id, itemId: item.id, direction: 'down' })}>↓</button>
              <button type="button" className="item-action" aria-label={`Supprimer ${name}`} onClick={() => {
                if (window.confirm(`Supprimer l'élément « ${name} » ?`)) {
                  onItemAction({ type: 'removeItem', blockId: block.id, itemId: item.id })
                  if (openItemId === item.id) setOpenItemId(null)
                }
              }}>✕</button>
            </div>
            {openItemId === item.id && <ItemFields item={item} onChange={(updated) => onItemAction({ type: 'updateItem', blockId: block.id, item: updated })} />}
          </div>
        )
      })}
      <button type="button" className="add-item" onClick={() => setOpenItemId(onItemAction({ type: 'addItem', blockId: block.id }) ?? null)}>
        + Ajouter un élément
      </button>
    </div>
  )
}
