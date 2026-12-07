import type { RefObject } from 'react'
import type { Basics, Block } from '../model/types'
import type { CvAction } from '../state/cvReducer'
import { BlockForm } from './BlockForm'

type ItemAction = Extract<CvAction, { type: 'addItem' | 'updateItem' | 'removeItem' | 'moveItem' }>

export function EditorPanel({ block, basics, zone, dirty, closeRef, onClose, onSave, onBlockChange, onBasicsChange, onItemAction }: {
  block: Block; basics: Basics; zone: string; dirty: boolean; closeRef: RefObject<HTMLButtonElement | null>
  onClose: () => void; onSave: () => void; onBlockChange: (block: Block) => void
  onBasicsChange: (partial: Partial<Basics>) => void; onItemAction: (action: ItemAction) => string | undefined
}) {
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
          <BlockForm key={block.id} block={block} basics={basics} onBlockChange={onBlockChange} onBasicsChange={onBasicsChange} onItemAction={onItemAction} />
        </div>
        <div className="editing-footer">
          <button type="button" className="cancel-editor" onClick={onClose}>Annuler</button>
          <button type="submit" className="save-editor" disabled={!dirty}>Enregistrer</button>
        </div>
      </form>
    </aside>
  )
}
