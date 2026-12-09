import { useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react'
import { DndContext, DragOverlay, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core'
import type { DragEndEvent, DragMoveEvent, DragStartEvent } from '@dnd-kit/core'
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import { moveItem, setLanguage } from './model/cv'
import { isValidBirthAge } from './model/dates'
import { blockLabels } from './model/labels'
import type { Basics, Block, BlockType, Cv, CvLanguage, CvStatus, ZoneId } from './model/types'
import { cvReducer } from './state/cvReducer'
import type { CvAction } from './state/cvReducer'
import { Icon, LibraryItem } from './components/Page'
import { CvSheet } from './components/CvSheet'
import { collisionDetection, dropTarget, zoneLabel } from './components/pageUtils'
import type { IconName } from './components/Page'
import type { DragSource, DropTarget } from './components/pageUtils'
import { BasicsForm } from './components/BasicsForm'
import { EditorPanel } from './components/EditorPanel'
import { blockHasInvalidPeriod } from './components/dateValidation'
import { ImportDropZone } from './components/ImportDropZone'
import { TemplatePicker } from './components/TemplatePicker'
import { backupFileName, serializeBackup } from './model/backup'
import { setMeta } from './storage/cvStore'
import { downloadBlob, downloadText } from './storage/download'
import { useAutoSave } from './state/useAutoSave'
import './App.css'

type Panel = 'models' | 'blocks' | 'information' | 'layout' | 'photo' | 'import'
const panels: { id: Panel; label: string; icon: IconName }[] = [
  { id: 'models', label: 'Modèles', icon: 'models' },
  { id: 'blocks', label: 'Blocs', icon: 'blocks' },
  { id: 'layout', label: 'Mise en page', icon: 'layout' },
  { id: 'photo', label: 'Photo', icon: 'photo' },
  { id: 'import', label: 'Importer', icon: 'import' },
  { id: 'information', label: 'Mes infos', icon: 'information' },
]

function ExportMenu({ exportJson, exportPdf, exportWord }: {
  exportJson: () => Promise<void>
  exportPdf: () => Promise<void>
  exportWord: () => Promise<void>
}) {
  const [open, setOpen] = useState(false)
  const [wordBusy, setWordBusy] = useState(false)
  const [error, setError] = useState('')
  const wrapper = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const jsonItem = useRef<HTMLButtonElement>(null)
  useEffect(() => { if (open) jsonItem.current?.focus() }, [open])
  useEffect(() => {
    if (!open) return
    function outside(event: MouseEvent) { if (!wrapper.current?.contains(event.target as Node)) setOpen(false) }
    document.addEventListener('mousedown', outside)
    return () => document.removeEventListener('mousedown', outside)
  }, [open])
  function close() { setOpen(false); trigger.current?.focus() }
  return <div className="export-menu" ref={wrapper} onKeyDown={(event) => {
    if (event.key === 'Escape' && open) { event.stopPropagation(); close() }
  }}>
    <button ref={trigger} type="button" className="export-trigger" aria-haspopup="menu" aria-expanded={open}
      onClick={() => { setError(''); setOpen(!open) }}>Exporter</button>
    {open && <div role="menu" className="export-popup">
      <button ref={jsonItem} type="button" role="menuitem" onClick={() => {
        exportJson().then(close).catch((reason: unknown) => {
          console.error('Export impossible :', reason)
          setError("Impossible d'exporter. Réessaie.")
          setOpen(false)
        })
      }}>Copie de secours (.json)</button>
      <button type="button" role="menuitem" onClick={() => {
        close()
        exportPdf().catch((reason: unknown) => {
          console.error('Export PDF impossible :', reason)
          setError("Impossible d'exporter. Réessaie.")
        })
      }}>PDF</button>
      <p role="none" className="export-hint">Dans la fenêtre d'impression, choisis « Enregistrer au format PDF ». Meilleur résultat avec Chrome ou Edge.</p>
      <button type="button" role="menuitem" disabled={wordBusy} onClick={() => {
        setError('')
        setWordBusy(true)
        void exportWord().then(close).catch((reason: unknown) => {
          console.error('Export Word impossible :', reason)
          setError("Le fichier Word n'a pas pu être créé.")
        }).finally(() => setWordBusy(false))
      }}>Word (.docx)</button>
      <p role="none" className="export-hint">Modifiable dans Word, LibreOffice ou Pages. Les coupures de page peuvent différer de l'aperçu.</p>
    </div>}
    {wordBusy && <span className="export-progress" role="status">Préparation du fichier Word…</span>}
    {error && <span role="alert" className="list-error">{error}</span>}
  </div>
}

function Editor({ initialCv, setNavigationGuard, unavailable }: {
  initialCv: Cv
  setNavigationGuard: (guard: (() => Promise<boolean>) | null) => void
  unavailable: boolean
}) {
  const [{ cv, selectedBlockId, editingBlockId }, dispatchCv] = useReducer(
    cvReducer, initialCv, (initial) => ({ cv: initial, selectedBlockId: null, editingBlockId: null }),
  )
  const { status, savedAt, retry, flush } = useAutoSave(cv)
  const [renaming, setRenaming] = useState(false)
  const [name, setName] = useState(cv.name)
  const [panel, setPanel] = useState<Panel>('blocks')
  const [active, setActive] = useState<DragSource | null>(null)
  const [target, setTarget] = useState<DropTarget | null>(null)
  const [draft, setDraft] = useState<Cv | null>(null)
  const [savedNotice, setSavedNotice] = useState<Cv | null>(null)
  const [languageNotice, setLanguageNotice] = useState('')
  const [exportNotice, setExportNotice] = useState<{ previous: CvStatus } | null>(null)
  const exportTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const languageTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const currentCvRef = useRef(cv)
  useLayoutEffect(() => { currentCvRef.current = cv }, [cv])
  useEffect(() => () => {
    if (noticeTimer.current) clearTimeout(noticeTimer.current)
    if (languageTimer.current) clearTimeout(languageTimer.current)
    if (exportTimer.current) clearTimeout(exportTimer.current)
  }, [])
  const selectedButtonRef = useRef<HTMLButtonElement>(null)
  const closeEditorRef = useRef<HTMLButtonElement>(null)
  const previousEditingRef = useRef<string | null>(null)
  const editingBlock = cv.blocks.find((block) => block.id === editingBlockId)
  const draftBlock = draft?.blocks.find((block) => block.id === editingBlockId)
  const basicsDirty = Boolean(draft && JSON.stringify(draft.basics) !== JSON.stringify(cv.basics))
  const blockDirty = Boolean(draftBlock && editingBlock &&
    JSON.stringify({ ...draftBlock, zone: editingBlock.zone }) !== JSON.stringify(editingBlock))
  const dirty = panel === 'information' ? basicsDirty : blockDirty || (editingBlock?.type === 'identity' && basicsDirty)
  const dirtyRef = useRef(false)
  useLayoutEffect(() => { dirtyRef.current = Boolean(dirty) }, [dirty])
  useEffect(() => {
    setNavigationGuard(async () => {
      if (dirtyRef.current && !window.confirm('Fermer sans enregistrer ?')) return false
      return flush()
    })
    return () => setNavigationGuard(null)
  }, [setNavigationGuard, flush])
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
      keyboardCodes: { start: ['Space'], cancel: ['Escape'], end: ['Space', 'Enter', 'Tab'] },
    }),
  )

  function dispatch(action: CvAction) {
    if (((action.type === 'add' || action.type === 'addAt') && action.blockType === 'identity' &&
      cv.blocks.some((block) => block.type === 'identity')) ||
      (action.type === 'duplicate' && cv.blocks.some((block) => block.id === action.blockId && block.type === 'identity'))) return
    if (action.type === 'openEditor' && panel === 'information') {
      if (dirty && !window.confirm('Fermer sans enregistrer ?')) return
      setPanel('blocks')
      setDraft(null)
    }
    const closesEditor = Boolean(editingBlockId) && (
      action.type === 'closeEditor' || action.type === 'add' || action.type === 'addAt' ||
      action.type === 'setTemplate' ||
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
    }
    if (action.type === 'openEditor') {
      if (action.blockId === editingBlockId) return
      const block = cv.blocks.find((item) => item.id === action.blockId)
      if (!block) throw new Error(`Bloc introuvable : ${action.blockId}`)
      setDraft(structuredClone(cv))
    }
    dispatchCv(action)
  }

  function saveDraft() {
    if (!dirty || !draft) return
    if (draftBlock && blockHasInvalidPeriod(draftBlock)) return
    if ((panel === 'information' || editingBlock?.type === 'identity') && !isValidBirthAge(draft.basics.birthDate.value)) return
    if (panel === 'information') {
      dispatchCv({ type: 'updateBasics', basics: draft.basics })
      setPanel('blocks')
    } else if (editingBlock && draftBlock) {
      dispatchCv({ type: 'update', block: { ...draftBlock, zone: editingBlock.zone } })
      if (editingBlock.type === 'identity') dispatchCv({ type: 'updateBasics', basics: draft.basics })
      dispatchCv({ type: 'closeEditor' })
    } else return
    setDraft(null)
  }

  async function saveNow() {
    if (unavailable) return
    if (noticeTimer.current) clearTimeout(noticeTimer.current)
    setSavedNotice(null)
    const snapshot = currentCvRef.current
    if (await flush() && currentCvRef.current === snapshot) {
      setSavedNotice(snapshot)
      noticeTimer.current = setTimeout(() => setSavedNotice(null), 2000)
    }
  }

  function markAsExported(previousStatus: CvStatus) {
    if (previousStatus === 'exporte' || previousStatus === 'archive') return
    dispatchCv({ type: 'setStatus', status: 'exporte' })
    setExportNotice({ previous: previousStatus })
    if (exportTimer.current) clearTimeout(exportTimer.current)
    exportTimer.current = setTimeout(() => setExportNotice(null), 8000)
  }

  async function exportPdf() {
    if (dirty && !window.confirm('Fermer sans enregistrer ?')) return
    await flush()
    // On prépare la feuille : rien de sélectionné, aucun panneau ouvert
    dispatchCv({ type: 'closeEditor' })
    dispatchCv({ type: 'select', blockId: null })
    setDraft(null)
    setPanel('blocks')
    await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
    const previousTitle = document.title
    const previousStatus = currentCvRef.current.status
    document.title = currentCvRef.current.name
    window.addEventListener('afterprint', () => {
      document.title = previousTitle
      markAsExported(previousStatus)
    }, { once: true })
    window.print()
  }

  async function exportWord() {
    if (dirty) {
      saveDraft()
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
    }
    if (!(await flush())) throw new Error("Le CV n'a pas pu être enregistré.")
    const current = currentCvRef.current
    const { buildDocx } = await import('./export/docx')
    const blob = await buildDocx(current)
    downloadBlob(`${current.name}.docx`, blob)
    markAsExported(current.status)
  }

  function undoExport() {
    if (!exportNotice) return
    dispatchCv({ type: 'setStatus', status: exportNotice.previous })
    if (exportTimer.current) clearTimeout(exportTimer.current)
    setExportNotice(null)
  }

  function switchPanel(next: Panel) {
    if (next === panel) return
    if ((panel === 'information' || (next === 'information' && editingBlockId)) && dirty &&
      !window.confirm('Fermer sans enregistrer ?')) return
    if (panel === 'information') setDraft(null)
    if (next === 'information') {
      if (editingBlockId) dispatchCv({ type: 'closeEditor' })
      setDraft(structuredClone(cv))
    }
    setPanel(next)
  }

  function updateDraft(action: CvAction): string | undefined {
    if (!draft) throw new Error('Brouillon introuvable.')
    const updated = cvReducer({ cv: draft, selectedBlockId: null, editingBlockId: null }, action).cv
    setDraft(updated)
    if (action.type === 'addItem') {
      const block = updated.blocks.find((item) => item.id === action.blockId)
      if (!block || !('items' in block)) throw new Error(`Bloc introuvable : ${action.blockId}`)
      return block.items.at(-1)?.id
    }
  }

  function updateBasics(basics: Partial<Basics>) {
    updateDraft({ type: 'updateBasics', basics })
  }

  function changeLanguage(language: CvLanguage) {
    if (language === cv.language) return
    dispatchCv({ type: 'setLanguage', language })
    setDraft((current) => current ? setLanguage(current, language) : null)
    if (languageTimer.current) clearTimeout(languageTimer.current)
    setLanguageNotice(`Titres et dates passés en ${language === 'en' ? 'anglais' : 'français'}. Tes titres personnalisés n'ont pas changé.`)
    languageTimer.current = setTimeout(() => setLanguageNotice(''), 4000)
  }

  function reorderItem(itemId: string, toIndex: number) {
    if (!draft || !draftBlock || !('items' in draftBlock)) throw new Error('Brouillon introuvable.')
    const from = draftBlock.items.findIndex((item) => item.id === itemId)
    if (from < 0 || toIndex < 0 || toIndex >= draftBlock.items.length) throw new Error('Position d’élément invalide.')
    let updated = draft
    for (let index = from; index !== toIndex; index += from < toIndex ? 1 : -1) {
      updated = moveItem(updated, draftBlock.id, itemId, from < toIndex ? 'down' : 'up')
    }
    setDraft(updated)
  }

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
        if (event.defaultPrevented) return
        event.preventDefault()
        if (editingBlockId) saveDraft()
        else void saveNow()
        return
      }
      if (event.key !== 'Escape' || active || event.defaultPrevented) return
      if (editingBlockId) dispatch({ type: 'closeEditor' })
      else if (panel === 'information') switchPanel('blocks')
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

  const nameParts = cv.basics.name.value.trim().split(/\s+/).filter(Boolean)
  const initials = nameParts.length ? [nameParts[0], ...(nameParts.length > 1 ? [nameParts[nameParts.length - 1]] : [])]
    .map((part) => Array.from(part)[0].toLocaleUpperCase('fr-FR')).join('') : ''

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
          <div className="brand"><a href="#/">← Mes CV</a>
            {renaming ? <form onSubmit={(event) => {
              event.preventDefault()
              if (name.trim()) dispatchCv({ type: 'rename', name: name.trim() })
              else setName(cv.name)
              setRenaming(false)
            }}><input aria-label="Nom du CV" value={name} autoFocus onChange={(event) => setName(event.target.value)}
              onBlur={() => { setName(cv.name); setRenaming(false) }}
              onKeyDown={(event) => { if (event.key === 'Escape') { event.stopPropagation(); setName(cv.name); setRenaming(false) } }} /></form> :
              <button type="button" className="rename-editor" onClick={() => { setName(cv.name); setRenaming(true) }}>{cv.name}</button>}
            <div className="editor-language" role="group" aria-label="Langue du CV">
              <button type="button" aria-pressed={cv.language === 'fr'} onClick={() => changeLanguage('fr')}>FR</button>
              <button type="button" aria-pressed={cv.language === 'en'} onClick={() => changeLanguage('en')}>EN</button>
            </div>
          </div>
          <div className="header-actions">
            {!unavailable && <span className={`save-status ${status}`} role="status">{status === 'saving' ? 'Enregistrement…' :
              status === 'failed' ? <>Échec de l'enregistrement <button type="button" onClick={retry}>Réessayer</button></> :
                savedNotice === cv ? 'Enregistré ✓' : `✓ Enregistré à ${savedAt.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`}</span>}
            <button type="button" className="save-editor header-save" disabled={unavailable} onClick={() => { void saveNow() }}>Enregistrer</button>
            <ExportMenu exportJson={async () => {
              await flush()
              const current = currentCvRef.current
              downloadText(backupFileName([current]), serializeBackup([current]))
              await setMeta('lastBackupAt', new Date().toISOString())
            }} exportPdf={exportPdf} exportWord={exportWord} />
          </div>
        </header>
        {exportNotice && <div className="export-notice" role="status">CV marqué comme exporté
          <button type="button" onClick={undoExport}>Annuler</button></div>}
        {languageNotice && <div className="language-notice" role="status">{languageNotice}</div>}
        <div className="workspace">
          <nav className="toolbar" aria-label="Outils de l’éditeur">
            {panels.map((item) => (
              <button key={item.id} type="button" className={`toolbar-button${panel === item.id ? ' active' : ''}`}
                data-information={item.id === 'information' ? 'true' : undefined}
                aria-current={panel === item.id ? 'page' : undefined} onClick={() => switchPanel(item.id)}>
                {item.id === 'information' ? <span className="account-avatar" aria-hidden="true">{initials || <Icon name="information" />}</span> : <Icon name={item.icon} />}
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
          <section className="editor-panel" aria-label={panel === 'blocks' ? 'Bibliothèque de blocs' : panels.find((item) => item.id === panel)?.label}>
            {panel === 'blocks' ? (
              <div className="library">
                <h1>Bibliothèque de blocs</h1>
                <p>Glisse un bloc dans une zone de la page. Tu peux aussi cliquer pour l'ajouter à sa place habituelle.</p>
                <div className="library-list">
                  {(Object.keys(blockLabels) as BlockType[]).map((type) => <LibraryItem key={type} type={type} dispatch={dispatch}
                    disabled={type === 'identity' && cv.blocks.some((block) => block.type === 'identity')} />)}
                </div>
              </div>
            ) : panel === 'models' ? (
              <div className="models-panel">
                <h1>Modèles</h1>
                <p>Choisis une structure. Tes blocs restent dans leur zone si elle existe.</p>
                <TemplatePicker selected={cv.templateId} onSelect={(templateId) =>
                  dispatch({ type: 'setTemplate', templateId })} compact />
              </div>
            ) : panel === 'information' && draft ? (
              <form className="information-form" onSubmit={(event) => { event.preventDefault(); saveDraft() }} onKeyDown={(event) => {
                if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
                  event.preventDefault()
                  saveDraft()
                }
              }}>
                <h1>Informations personnelles</h1>
                <BasicsForm basics={draft.basics} language={cv.language} onChange={updateBasics} />
                <div className="editing-footer">
                  <button type="button" className="cancel-editor" onClick={() => switchPanel('blocks')}>Annuler</button>
                  <button type="submit" className="save-editor" disabled={!dirty || !isValidBirthAge(draft.basics.birthDate.value)}>Enregistrer</button>
                </div>
              </form>
            ) : (
              panel === 'import' ? <div className="import-panel">
                <h1>Importer</h1>
                <ImportDropZone />
                <p className="import-hint">Word et PDF arrivent en Phase 3.</p>
              </div> : <div className="coming-soon">
                <h1>{panels.find((item) => item.id === panel)?.label}</h1>
                <p>Arrive bientôt · Phase 2</p>
              </div>
            )}
          </section>
          <main className="preview-area">
            <CvSheet cv={cv} selectedBlockId={selectedBlockId} selectedButtonRef={selectedButtonRef} editing={!!editingBlock}
              active={active} target={target} dispatch={dispatch} />
          </main>
          {editingBlock && draftBlock && draft && <EditorPanel key={editingBlock.id} block={draftBlock} basics={draft.basics} language={cv.language}
            zone={zoneLabel(cv, editingBlock.zone)} dirty={Boolean(dirty)} closeRef={closeEditorRef}
            onClose={() => dispatch({ type: 'closeEditor' })} onSave={saveDraft}
            onBlockChange={(block: Block) => updateDraft({ type: 'update', block })}
            onBasicsChange={updateBasics} onItemAction={updateDraft} onReorder={reorderItem} />}
        </div>
      </div>
      <DragOverlay dropAnimation={null}>
        {active && <div className="drag-overlay">{active.title}</div>}
      </DragOverlay>
    </DndContext>
  )
}

export default Editor
