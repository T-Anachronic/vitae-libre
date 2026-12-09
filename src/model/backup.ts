import { normalizeCv } from './cv'
import type { Cv } from './types'

export const BACKUP_FORMAT = 'vitae-libre'
export const BACKUP_VERSION = 1

export type BackupFile = { format: typeof BACKUP_FORMAT; formatVersion: number; exportedAt: string; cvs: Cv[] }
export type ParsedBackup = { cvs: Cv[]; ignored: number; error?: string }

export function serializeBackup(cvs: Cv[], now = new Date()): string {
  const file: BackupFile = { format: BACKUP_FORMAT, formatVersion: BACKUP_VERSION, exportedAt: now.toISOString(), cvs }
  return JSON.stringify(file, null, 2)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

// Donne de nouveaux identifiants au CV, à ses blocs et à ses éléments
function withNewIds(cv: Cv): Cv {
  const copy = structuredClone(cv)
  copy.id = crypto.randomUUID()
  for (const block of copy.blocks) {
    block.id = crypto.randomUUID()
    if ('items' in block) for (const item of block.items) item.id = crypto.randomUUID()
  }
  return copy
}

export function parseBackup(text: string, existingCvs: Cv[]): ParsedBackup {
  let data: unknown
  try { data = JSON.parse(text) } catch { return { cvs: [], ignored: 0, error: "Ce fichier n'est pas un fichier JSON valide." } }
  if (!isRecord(data)) return { cvs: [], ignored: 0, error: "Ce fichier n'est pas une copie de secours de Vitae Libre." }

  let sources: unknown[]
  if ('schemaVersion' in data && !('format' in data)) sources = [data]
  else {
    if (data.format !== BACKUP_FORMAT) return { cvs: [], ignored: 0, error: "Ce fichier n'est pas une copie de secours de Vitae Libre." }
    if (typeof data.formatVersion === 'number' && data.formatVersion > BACKUP_VERSION) {
      return { cvs: [], ignored: 0, error: "Ce fichier vient d'une version plus récente de Vitae Libre." }
    }
    if (typeof data.formatVersion !== 'number' || !Array.isArray(data.cvs)) {
      return { cvs: [], ignored: 0, error: "Ce fichier n'est pas une copie de secours de Vitae Libre." }
    }
    sources = data.cvs
  }

  const names = new Set(existingCvs.map((cv) => cv.name))
  const cvs: Cv[] = []
  let ignored = 0
  for (const source of sources) {
    const normalized = normalizeCv(source)
    if (!normalized) { ignored += 1; continue }
    const cv = withNewIds(normalized)
    if (names.has(cv.name)) cv.name = `${cv.name} (importé)`
    names.add(cv.name)
    cvs.push(cv)
  }
  return { cvs, ignored }
}

export function backupFileName(cvs: Cv[], now = new Date()): string {
  if (cvs.length === 1) {
    const slug = cvs[0].name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
    return `${slug || 'cv'}.vitae.json`
  }
  const pad = (n: number) => String(n).padStart(2, '0')
  return `vitae-libre-sauvegarde-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.json`
}
