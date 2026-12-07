import { useState } from 'react'
import type { RefObject } from 'react'
import type { Basics, Block } from '../model/types'
import { BlockForm, type ItemAction } from './BlockForm'
import { blockHasInvalidPeriod } from './dateValidation'

export function EditorPanel({ block, basics, zone, dirty, closeRef, onClose, onSave, onBlockChange, onBasicsChange, onItemAction, onReorder }: {
  block: Block; basics: Basics; zone: string; dirty: boolean; closeRef: RefObject<HTMLButtonElement | null>
  onClose: () => void; onSave: () => void; onBlockChange: (block: Block) => void
  onBasicsChange: (partial: Partial<Basics>) => void; onItemAction: (action: ItemAction) => string | undefined
  onReorder: (itemId: string, toIndex: number) => void
}) {
  const [openItemId, setOpenItemId] = useState<string | null>(null)
  const [focusItemId, setFocusItemId] = useState<string | null>(null)
  const invalid = blockHasInvalidPeriod(block)
  return (
    <aside className="editing-panel" aria-label={`Modifier : ${block.title}`} onKeyDown={(event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
        event.preventDefault()
        onSave()
      }
    }}>
      <div className="editing-header">
        <h2>Modifier : {block.title}</h2>
        <button type="button" className="icon-button close-editor" aria-label="Fermer" ref={closeRef} onClick={onClose}>✕</button>
      </div>
      <form className="editing-form" onSubmit={(event) => { event.preventDefault(); onSave() }}>
        <div className="editing-fields">
          <p>{zone}</p>
          <label className="form-field">
            Titre du bloc
            <input type="text" value={block.title} onChange={(event) => onBlockChange({ ...block, title: event.target.value })} />
          </label>
          <label className="check-field">
            <input type="checkbox" checked={block.visible} onChange={(event) => onBlockChange({ ...block, visible: event.target.checked })} />
            Afficher ce bloc sur le CV
          </label>
          <BlockForm key={block.id} block={block} basics={basics} openItemId={openItemId} focusItemId={focusItemId}
            onOpenItem={(id) => { setOpenItemId(id); setFocusItemId(null) }} onBlockChange={onBlockChange}
            onBasicsChange={onBasicsChange} onItemAction={onItemAction} onReorder={onReorder} />
        </div>
        {'items' in block && <div className="add-item-footer">
          <button type="button" className="add-item" onClick={() => {
            const id = onItemAction({ type: 'addItem', blockId: block.id }) ?? null
            setOpenItemId(id)
            setFocusItemId(id)
          }}>+ Ajouter un élément</button>
        </div>}
        <div className="editing-footer">
          <button type="button" className="cancel-editor" onClick={onClose}>Annuler</button>
          <button type="submit" className="save-editor" disabled={!dirty || invalid}>Enregistrer</button>
        </div>
      </form>
    </aside>
  )
}
