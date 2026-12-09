import { useEffect, useRef, useState } from 'react'
import { createEmptyCv, duplicateCv, duplicateCvInLanguage, renameCv, setStatus } from '../model/cv'
import { createExampleCv } from '../model/example'
import { templates } from '../model/templates'
import type { Cv, CvLanguage, CvStatus, TemplateId } from '../model/types'
import { backupFileName, serializeBackup } from '../model/backup'
import { deleteCv, getMeta, listCvs, saveCv, setMeta } from '../storage/cvStore'
import { downloadBlob, downloadText } from '../storage/download'
import { backupIsStale, formatBackupDate, formatCvDate } from './cvListDate'
import { ImportDropZone } from './ImportDropZone'

async function exportCvs(cvs: Cv[]) {
  downloadText(backupFileName(cvs), serializeBackup(cvs))
  await setMeta('lastBackupAt', new Date().toISOString())
}

async function exportWord(cv: Cv) {
  const { buildDocx } = await import('../export/docx')
  const blob = await buildDocx(cv)
  downloadBlob(`${cv.name}.docx`, blob)
  if (cv.status !== 'archive' && cv.status !== 'exporte') await saveCv(setStatus(cv, 'exporte'))
}

function ImportDialog({ close, imported }: { close: () => void; imported: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => { dialog.current?.showModal() }, [])
  return <dialog ref={dialog} className="new-cv-dialog" onClose={close}>
    <div className="dialog-heading"><h2>Importer une copie de secours</h2><button type="button" aria-label="Fermer" onClick={() => dialog.current?.close()}>✕</button></div>
    <ImportDropZone onImported={imported} />
    <div className="dialog-footer"><button type="button" className="cancel-editor" onClick={() => dialog.current?.close()}>Fermer</button></div>
  </dialog>
}

const statuses: Record<CvStatus, string> = {
  'en-cours': 'En cours', termine: 'Terminé', exporte: 'Exporté', archive: 'Archivé',
}

function NewCvDialog({ close, created }: { close: () => void; created: (cv: Cv) => Promise<void> }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [name, setName] = useState('Mon CV')
  const [language, setLanguage] = useState<CvLanguage>('fr')
  const [template, setTemplate] = useState<TemplateId | null>(null)
  const [example, setExample] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => { dialog.current?.showModal() }, [])

  async function submit() {
    if (!template || !name.trim() || busy) return
    const cv = example ? { ...createExampleCv(language), name: name.trim() } : createEmptyCv(name.trim(), template, language)
    setBusy(true)
    try { await created(cv) } catch (reason) {
      console.error('Création du CV impossible :', reason)
      setError('Impossible de créer le CV. Réessaie.')
      setBusy(false)
    }
  }

  return <dialog ref={dialog} className="new-cv-dialog" onClose={close}>
    <form onSubmit={(event) => { event.preventDefault(); void submit() }}>
      <div className="dialog-heading"><h2>Nouveau CV</h2><button type="button" aria-label="Fermer" onClick={() => dialog.current?.close()}>✕</button></div>
      <label className="form-field">Nom du CV<input autoFocus required value={name} onChange={(event) => setName(event.target.value)} /></label>
      <fieldset><legend>Langue du CV</legend><div className="language-choice">
        <button type="button" aria-pressed={language === 'fr'} onClick={() => setLanguage('fr')}>Français</button>
        <button type="button" aria-pressed={language === 'en'} onClick={() => setLanguage('en')}>English</button>
      </div></fieldset>
      <fieldset><legend>Modèle</legend><div className="template-choices">
        {Object.values(templates).map((item) => <button key={item.id} type="button" disabled={item.id !== 'lateral-gauche'}
          aria-pressed={template === item.id} onClick={() => setTemplate(item.id)}>
          <TemplateThumbnail templateId={item.id} /><span>{item.name}</span>{item.id !== 'lateral-gauche' && <small>Bientôt</small>}
        </button>)}
      </div></fieldset>
      <p className="template-help">Choisis d'abord un modèle : il découpe la page en zones qui accueillent les blocs.</p>
      <label className="check-field"><input type="checkbox" checked={example} onChange={(event) => setExample(event.target.checked)} /> Remplir avec un exemple</label>
      {error && <p role="alert" className="list-error">{error}</p>}
      <div className="dialog-footer"><button type="button" className="cancel-editor" onClick={() => dialog.current?.close()}>Annuler</button>
        <button type="submit" className="save-editor" disabled={!template || !name.trim() || busy}>Créer le CV</button></div>
    </form>
  </dialog>
}

function TemplateThumbnail({ templateId }: { templateId: TemplateId }) {
  return <span aria-hidden="true" className={`template-thumbnail thumbnail-${templateId}`}>
    {templates[templateId].zones.map((zone) => <span key={zone.id} className={`thumbnail-${zone.id}`} />)}
  </span>
}

function CvRow({ cv, change }: { cv: Cv; change: (operation: () => Promise<void>) => void }) {
  function rename() {
    const name = window.prompt('Nouveau nom du CV :', cv.name)
    if (name?.trim() && name.trim() !== cv.name) change(() => saveCv(renameCv(cv, name.trim())))
  }
  return <tr>
    <td><TemplateThumbnail templateId={cv.templateId} /></td>
    <td><a href={`#/cv/${encodeURIComponent(cv.id)}`}>{cv.name}</a></td>
    <td><span className={`status-dot status-${cv.status}`} />{statuses[cv.status]}</td>
    <td>{templates[cv.templateId].name}</td><td>{cv.language === 'fr' ? 'Français' : 'English'}</td><td>{formatCvDate(cv.updatedAt)}</td>
    <td><div className="row-actions">
      <a href={`#/cv/${encodeURIComponent(cv.id)}`}>Ouvrir</a>
      <button type="button" onClick={() => change(() => saveCv(duplicateCv(cv)))}>Dupliquer</button>
      <button type="button" onClick={() => change(async () => {
        const copy = duplicateCvInLanguage(cv, cv.language === 'fr' ? 'en' : 'fr')
        await saveCv(copy)
        window.location.hash = `#/cv/${encodeURIComponent(copy.id)}`
      })}>Version {cv.language === 'fr' ? 'anglaise' : 'française'}</button>
      <button type="button" onClick={rename}>Renommer</button>
      <button type="button" onClick={() => change(() => exportCvs([cv]))}>Exporter .json</button>
      <button type="button" onClick={() => change(() => exportWord(cv))}>Exporter Word</button>
      <label><span className="visually-hidden">Changer l'état de {cv.name}</span>
        <select value={cv.status} onChange={(event) => change(() => saveCv(setStatus(cv, event.target.value as CvStatus)))}>
          <option value="en-cours">En cours</option><option value="termine">Terminé</option>
          <option value="exporte">Exporté</option>
          <option value="archive">Archivé</option>
        </select>
      </label>
      <button type="button" onClick={() => {
        if (window.confirm(`Supprimer définitivement « ${cv.name} » ? Cette action ne peut pas être annulée.`)) change(() => deleteCv(cv.id))
      }}>Supprimer</button>
    </div></td>
  </tr>
}

function CvTable({ cvs, change }: { cvs: Cv[]; change: (operation: () => Promise<void>) => void }) {
  return <div className="table-scroll"><table className="cv-table"><thead><tr>
    <th><span className="visually-hidden">Aperçu</span></th><th>Nom</th><th>État</th><th>Modèle</th><th>Langue</th><th>Modification</th><th>Actions</th>
  </tr></thead><tbody>{cvs.map((cv) => <CvRow key={cv.id} cv={cv} change={change} />)}</tbody></table></div>
}

export function CvList({ message }: { message: string }) {
  const [cvs, setCvs] = useState<Cv[]>([])
  const [loading, setLoading] = useState(true)
  const [dialog, setDialog] = useState(false)
  const [importDialog, setImportDialog] = useState(false)
  const [lastBackup, setLastBackup] = useState<unknown>(null)
  const [error, setError] = useState('')

  async function refresh() {
    setCvs(await listCvs())
    setLastBackup(await getMeta('lastBackupAt'))
  }
  useEffect(() => {
    let active = true
    Promise.all([listCvs(), getMeta('lastBackupAt')]).then(([items, backup]) => {
      if (active) { setCvs(items); setLastBackup(backup) }
    }).catch((reason: unknown) => {
      console.error('Lecture des CV impossible :', reason)
      if (active) setError('Impossible de lire les CV.')
    }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])
  function change(operation: () => Promise<void>) {
    void operation().then(refresh).catch((reason: unknown) => {
      console.error('Modification du CV impossible :', reason)
      setError('Impossible de modifier le CV. Réessaie.')
    })
  }
  const active = cvs.filter((cv) => cv.status !== 'archive')
  const archived = cvs.filter((cv) => cv.status === 'archive')
  return <main className="cv-list-page">
    <header className="list-heading"><div><h1>Mes CV</h1><p>Tous tes CV, enregistrés dans ce navigateur.</p></div>
      {!loading && cvs.length > 0 && <div className="list-actions">
        <button type="button" className="secondary-button" onClick={() => setImportDialog(true)}>Importer</button>
        <button type="button" className="secondary-button" onClick={() => change(() => exportCvs(cvs))}>Tout sauvegarder</button>
        <button type="button" className="primary-button" onClick={() => setDialog(true)}>+ Nouveau CV</button></div>}</header>
    {message && <p role="status">{message}</p>}
    {error && <p role="alert" className="list-error">{error}</p>}
    {loading ? <p>Chargement…</p> : cvs.length === 0 ? <div className="empty-cvs"><h2>Crée ton premier CV</h2>
      <button type="button" className="primary-button" onClick={() => setDialog(true)}>+ Nouveau CV</button>
      <p><button type="button" className="link-button" onClick={() => setImportDialog(true)}>ou importer une copie de secours</button></p></div> :
      <>{active.length > 0 && <CvTable cvs={active} change={change} />}
        {archived.length > 0 && <details className="archived-cvs"><summary>Archivés ({archived.length})</summary><CvTable cvs={archived} change={change} /></details>}</>}
    <p className="list-footnote">Tes CV restent dans ce navigateur. Dernière copie de secours : {formatBackupDate(lastBackup)}.
      {backupIsStale(lastBackup) && <> <span className="backup-warning">Pense à faire « Tout sauvegarder ».</span></>}</p>
    {importDialog && <ImportDialog close={() => setImportDialog(false)} imported={() => { void refresh() }} />}
    {dialog && <NewCvDialog close={() => setDialog(false)} created={async (cv) => {
      await saveCv(cv)
      window.location.hash = `#/cv/${encodeURIComponent(cv.id)}`
    }} />}
  </main>
}
