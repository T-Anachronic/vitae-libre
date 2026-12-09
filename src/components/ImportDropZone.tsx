import { useRef, useState } from 'react'
import { parseBackup } from '../model/backup'
import type { Cv } from '../model/types'
import { listCvs, saveCv } from '../storage/cvStore'

const MAX_SIZE = 5 * 1024 * 1024

type Result = { imported: Cv[]; ignored: number } | { error: string } | null

export function ImportDropZone({ onImported }: { onImported?: () => void }) {
  const input = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<Result>(null)

  async function importFile(file: File) {
    setBusy(true)
    setResult(null)
    try {
      if (file.size > MAX_SIZE) { setResult({ error: 'Ce fichier est trop gros (5 Mo maximum).' }); return }
      const parsed = parseBackup(await file.text(), await listCvs())
      if (parsed.error) { setResult({ error: parsed.error }); return }
      if (parsed.cvs.length === 0) {
        setResult({ error: parsed.ignored > 0 ? 'Aucun CV lisible dans ce fichier.' : 'Ce fichier ne contient aucun CV.' })
        return
      }
      for (const cv of parsed.cvs) await saveCv(cv)
      setResult({ imported: parsed.cvs, ignored: parsed.ignored })
      onImported?.()
    } catch (reason) {
      console.error('Import impossible :', reason)
      setResult({ error: "Impossible d'importer ce fichier. Réessaie." })
    } finally {
      setBusy(false)
      if (input.current) input.current.value = ''
    }
  }

  return <div className="import-zone">
    <button type="button" className={`drop-zone${over ? ' over' : ''}`} disabled={busy} onClick={() => input.current?.click()}
      onDragOver={(event) => { event.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)}
      onDrop={(event) => {
        event.preventDefault()
        setOver(false)
        const file = event.dataTransfer.files[0]
        if (file) void importFile(file)
      }}>
      <svg aria-hidden="true" viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />
      </svg>
      <span>Dépose ton fichier .json ici ou clique pour le choisir</span>
    </button>
    <input ref={input} type="file" accept=".json,application/json" hidden tabIndex={-1}
      onChange={(event) => { const file = event.target.files?.[0]; if (file) void importFile(file) }} />
    <div aria-live="polite" className="import-result">
      {busy && <p>Import en cours…</p>}
      {result && 'error' in result && <p className="list-error">{result.error}</p>}
      {result && 'imported' in result && <>
        <p>{result.imported.length === 1 ? `1 CV importé : ${result.imported[0].name}` : `${result.imported.length} CV importés`}
          {result.ignored > 0 && ` (${result.ignored} ignoré${result.ignored > 1 ? 's' : ''})`}</p>
        {result.imported.length === 1 && <a className="open-imported" href={`#/cv/${encodeURIComponent(result.imported[0].id)}`}>Ouvrir</a>}
      </>}
    </div>
  </div>
}
