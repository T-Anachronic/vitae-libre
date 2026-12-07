import { useState } from 'react'
import type { RefObject } from 'react'
import { isValidBirthAge } from '../model/dates'
import type { Basics, Block, CvLanguage } from '../model/types'
import { BlockForm, type ItemAction } from './BlockForm'
import { blockHasInvalidPeriod } from './dateValidation'
import { Icon } from './Page'

export function EditorPanel({ block, basics, language, zone, dirty, closeRef, onClose, onSave, onBlockChange, onBasicsChange, onItemAction, onReorder }: {
  block: Block; basics: Basics; language: CvLanguage; zone: string; dirty: boolean; closeRef: RefObject<HTMLButtonElement | null>
  onClose: () => void; onSave: () => void; onBlockChange: (block: Block) => void
  onBasicsChange: (partial: Partial<Basics>) => void; onItemAction: (action: ItemAction) => string | undefined
  onReorder: (itemId: string, toIndex: number) => void
}) {
  const [openItemId, setOpenItemId] = useState<string | null>(null)
  const [focusItemId, setFocusItemId] = useState<string | null>(null)
  const [renaming, setRenaming] = useState(false)
  const [title, setTitle] = useState(block.title)
  const [originalTitle, setOriginalTitle] = useState(block.title)
  const invalid = blockHasInvalidPeriod(block) || (block.type === 'identity' && !isValidBirthAge(basics.birthDate.value)) ||
    (renaming && !title.trim())
  function finishRename() {
    const next = title.trim() || originalTitle
    if (next !== block.title) onBlockChange({ ...block, title: next })
    setRenaming(false)
  }
  return (
    <aside className="editing-panel" aria-label={block.type === 'identity' ? 'Mes informations' : `Modifier : ${block.title}`} onKeyDown={(event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
        event.preventDefault()
        if (!invalid) onSave()
      }
    }}>
      <div className="editing-header">
        <div className="editing-title">
          {block.type === 'identity' ? <h2>Mes informations</h2> : renaming ?
            <input aria-label="Nom du bloc" lang={language} spellCheck autoFocus value={title} onChange={(event) => {
              setTitle(event.target.value)
              onBlockChange({ ...block, title: event.target.value })
            }} onBlur={finishRename}
              onKeyDown={(event) => {
                if (event.key === 'Enter') { event.preventDefault(); event.stopPropagation(); finishRename() }
                if (event.key === 'Escape') {
                  event.preventDefault(); event.stopPropagation()
                  onBlockChange({ ...block, title: originalTitle })
                  setRenaming(false)
                }
              }} /> :
            <><h2>{block.title}</h2><button type="button" className="icon-button" aria-label="Renommer le bloc"
              onClick={() => { setTitle(block.title); setOriginalTitle(block.title); setRenaming(true) }}><Icon name="edit" /></button></>}
        </div>
        <button type="button" className="icon-button close-editor" aria-label="Fermer" ref={closeRef} onClick={onClose}>✕</button>
      </div>
      <form className="editing-form" onSubmit={(event) => { event.preventDefault(); onSave() }}>
        <div className="editing-fields">
          <p>{zone}</p>
          <label className="check-field">
            <input type="checkbox" checked={block.visible} onChange={(event) => onBlockChange({ ...block, visible: event.target.checked })} />
            Afficher ce bloc sur le CV
          </label>
          <BlockForm key={block.id} block={block} basics={basics} language={language} openItemId={openItemId} focusItemId={focusItemId}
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
