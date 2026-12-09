import { describe, expect, it } from 'vitest'
import { backupFileName, parseBackup, serializeBackup } from './backup'
import { createEmptyCv } from './cv'
import { createExampleCv } from './example'

const strip = (cv: ReturnType<typeof createExampleCv>) => {
  const copy = structuredClone(cv) as unknown as { id?: string; blocks: { id?: string; items?: { id?: string }[] }[] }
  delete copy.id
  for (const block of copy.blocks) { delete block.id; block.items?.forEach((item) => delete item.id) }
  return copy
}

describe('copie de secours', () => {
  it('aller-retour identique hors identifiants', () => {
    const cv = createExampleCv('fr')
    const result = parseBackup(serializeBackup([cv]), [])
    expect(result.error).toBeUndefined()
    expect(result.cvs).toHaveLength(1)
    expect(result.cvs[0].id).not.toBe(cv.id)
    expect(strip(result.cvs[0])).toEqual(strip(cv))
  })

  it('refuse un JSON invalide, un format étranger et une version future', () => {
    expect(parseBackup('{pas du json', []).error).toBeTruthy()
    expect(parseBackup(JSON.stringify({ format: 'autre', formatVersion: 1, cvs: [] }), []).error).toBeTruthy()
    expect(parseBackup(JSON.stringify({ format: 'vitae-libre', formatVersion: 2, cvs: [] }), []).error)
      .toBe("Ce fichier vient d'une version plus récente de Vitae Libre.")
  })

  it('accepte un CV seul', () => {
    const cv = createEmptyCv('Seul', 'lateral-gauche', 'fr')
    const result = parseBackup(JSON.stringify(cv), [])
    expect(result.cvs).toHaveLength(1)
    expect(result.cvs[0].name).toBe('Seul')
  })

  it('ajoute (importé) en cas de collision de nom et ne réutilise pas les id', () => {
    const cv = createEmptyCv('Mon CV', 'lateral-gauche', 'fr')
    const result = parseBackup(serializeBackup([cv]), [cv])
    expect(result.cvs[0].name).toBe('Mon CV (importé)')
    expect(result.cvs[0].id).not.toBe(cv.id)
  })

  it('ignore un CV illisible', () => {
    const cv = createEmptyCv('Bon', 'lateral-gauche', 'fr')
    const text = JSON.stringify({ format: 'vitae-libre', formatVersion: 1, exportedAt: '', cvs: [cv, { n: 1 }] })
    const result = parseBackup(text, [])
    expect(result.cvs).toHaveLength(1)
    expect(result.ignored).toBe(1)
  })

  it('nomme les fichiers', () => {
    const cv = createEmptyCv('Mon CV Été', 'lateral-gauche', 'fr')
    expect(backupFileName([cv])).toBe('mon-cv-ete.vitae.json')
    expect(backupFileName([cv, cv], new Date(2026, 11, 2))).toBe('vitae-libre-sauvegarde-2026-12-02.json')
  })
})
