import { describe, expect, it } from 'vitest'
import { createBlock, createEmptyCv, normalizeCv } from './cv'
import { createExampleCv } from './example'
import { richTextToPlain } from './richText'

describe('Création et lecture des CV', () => {
  it('utilise le modèle et la langue choisis, avec leurs zones', () => {
    const cv = createEmptyCv('CV', 'm16', 'en')
    expect(cv).toMatchObject({ templateId: 'm16', language: 'en', layout: { columnSplit: 34 } })
    expect(cv.blocks).toEqual([])
    expect(createExampleCv('en').language).toBe('en')
  })

  it('complète les champs manquants sans modifier les données originales', () => {
    const source = { schemaVersion: 1, id: 'cv', name: 'CV', blocks: [{ id: 'b', type: 'summary', text: 'Bonjour' }] }
    const copy = structuredClone(source)
    const result = normalizeCv(source)
    expect(result).toMatchObject({ language: 'fr', status: 'en-cours', templateId: 'm1',
      layout: { columnSplit: 34, headerHeight: 18, topHeight: 14, bottomHeight: 22, footerHeight: 12 },
      basics: { name: { value: '', visible: true } } })
    expect(result?.blocks[0]).toMatchObject({ id: 'b', title: 'Titre / Accroche', zone: 'main' })
    const block = result?.blocks[0]
    expect(block?.type === 'summary' && richTextToPlain(block.text)).toBe('Bonjour')
    expect(source).toEqual(copy)
  })

  it('utilise la langue du CV pour un titre manquant', () => {
    const source = { schemaVersion: 1, id: 'cv', name: 'CV', language: 'en', blocks: [{ id: 'b', type: 'summary' }] }
    expect(normalizeCv(source)?.blocks[0].title).toBe('Profile')
  })

  it('nettoie les textes riches de chaque bloc et élément', () => {
    const source = createExampleCv('fr')
    const experience = source.blocks.find((block) => block.type === 'experience')
    if (!experience || experience.type !== 'experience') throw new Error('Expérience absente')
    experience.items[0].description = {
      type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Lien',
        marks: [{ type: 'link', attrs: { href: 'javascript:alert(1)' } }] }] }],
    }
    const result = normalizeCv(source)
    const normalized = result?.blocks.find((block) => block.type === 'experience')
    expect(normalized?.type === 'experience' && normalized.items[0].description).toEqual({
      type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Lien' }] }],
    })

  })

  it.each([
    ['lateral-gauche', 'm1'],
    ['lateral-droite', 'm3'],
    ['une-colonne', 'm14'],
    ['bandeau-deux-colonnes', 'm16'],
  ] as const)('migre le modèle %s vers %s', (oldId, newId) => {
    const cv = createEmptyCv('CV', 'm1', 'fr')
    const result = normalizeCv({ ...cv, templateId: oldId })
    expect(result?.templateId).toBe(newId)
  })

  it('migre les anciennes colonnes du bandeau', () => {
    const cv = createEmptyCv('CV', 'm1', 'fr')
    const first = createBlock('experience', 'col1')
    const second = createBlock('skills', 'col2')
    const result = normalizeCv({ ...cv, templateId: 'bandeau-deux-colonnes', blocks: [first, second] })
    expect(result?.blocks.map((block) => block.zone)).toEqual(['main', 'side'])
  })

  it('refuse les données inutilisables sans supprimer silencieusement des blocs', () => {
    const cv = createEmptyCv('CV', 'm1', 'fr')
    expect(normalizeCv(null)).toBeNull()
    expect(normalizeCv({ ...cv, schemaVersion: 2 })).toBeNull()
    expect(normalizeCv({ ...cv, templateId: 'inconnu' })?.templateId).toBe('m1')
    expect(normalizeCv({ ...cv, blocks: [{ id: 'x', type: 'inconnu' }] })).toBeNull()
    const block = createBlock('identity', 'side')
    expect(normalizeCv({ ...cv, blocks: [block, block] })).toBeNull()
    expect(normalizeCv({ ...cv, basics: { name: { value: 42 } } })).toBeNull()
  })
})
