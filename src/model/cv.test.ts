import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  addBlock, addItem, createBlock, createEmptyCv, createItem, duplicateBlock, duplicateCv, duplicateCvInLanguage, duplicateItem, moveBlock, moveItem,
  moveBlockToZone, removeBlock, removeItem, renameCv, setLanguage, setStatus, setTemplate, updateBasics, updateBlock, updateItem, defaultLayout, setLayout,
} from './cv'
import { blockLabels, cvBlockTitles, defaultBlockTitle, levelSuggestions } from './labels'
import { defaultZoneFor, templateZones, templates } from './templates'
import { createExampleCv } from './example'
import { emptyRichText, richTextFromPlain, richTextToPlain } from './richText'
import type { Block, BlockType, Cv, ZoneId } from './types'

afterEach(() => vi.useRealTimers())

function withExperience(): Cv {
  const cv = createEmptyCv('Mon CV', 'm1', 'fr')
  cv.blocks.push(createBlock('identity', 'side'), createBlock('summary', 'main'))
  const experience = createBlock('experience', 'main')
  if (experience.type !== 'experience') throw new Error('Type de bloc incorrect')
  experience.items.push({
    id: 'element-1', position: 'Poste', organization: 'Structure', location: 'Lyon',
    startDate: '2020', endDate: '', current: true, description: richTextFromPlain('Description'),
  })
  cv.blocks.push(experience)
  return cv
}

describe('Modèle de CV', () => {
  it('crée un élément vide adapté à chaque bloc de liste', () => {
    const groups: [BlockType[], object][] = [
      [['experience', 'volunteer'], { position: '', organization: '', location: '', startDate: '', endDate: '', current: false, description: emptyRichText() }],
      [['education', 'certificates'], { degree: '', institution: '', location: '', startDate: '', endDate: '', description: emptyRichText() }],
      [['skills', 'computerSkills', 'softSkills', 'languages', 'awards', 'interests'], { name: '', level: '', description: emptyRichText() }],
      [['references'], { name: '', role: '', contact: '', description: emptyRichText() }],
    ]
    for (const [types, fields] of groups) {
      for (const type of types) {
        const item = createItem(type)
        expect(item).toEqual({ id: expect.any(String), ...fields })
        expect(item.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i)
        expect(item.id).not.toBe(createItem(type).id)
      }
    }
    for (const type of ['identity', 'summary', 'free'] as BlockType[]) {
      expect(() => createItem(type)).toThrow('Type de bloc incompatible')
    }
  })

  it('ajoute, modifie, déplace et supprime des éléments sans modifier le CV initial', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-01-01T00:00:00.000Z'))
    const cv = withExperience()
    const before = structuredClone(cv)
    const blockId = cv.blocks[2].id
    vi.setSystemTime(new Date('2026-01-02T00:00:00.000Z'))
    const added = addItem(cv, blockId)
    const block = added.blocks[2]
    if (block.type !== 'experience') throw new Error('Type de bloc incorrect')
    const item = { ...block.items[1], position: 'Nouveau poste' }
    const updated = updateItem(added, blockId, item)
    item.position = 'Modifié après coup'
    expect(updated.blocks[2]).toMatchObject({ items: [{ id: 'element-1' }, { position: 'Nouveau poste' }] })
    const moved = moveItem(updated, blockId, item.id, 'up')
    expect(moved.blocks[2]).toMatchObject({ items: [{ id: item.id }, { id: 'element-1' }] })
    expect(moveItem(moved, blockId, item.id, 'up').blocks).toEqual(moved.blocks)
    expect(moveItem(moved, blockId, 'element-1', 'down').blocks).toEqual(moved.blocks)
    expect(moveItem(moved, blockId, item.id, 'down').blocks).toEqual(updated.blocks)
    const removed = removeItem(moved, blockId, item.id)
    expect(removed.blocks[2]).toMatchObject({ items: [{ id: 'element-1' }] })
    for (const result of [added, updated, moved, removed]) expect(result.updatedAt).toBe('2026-01-02T00:00:00.000Z')
    expect(cv).toEqual(before)
  })

  it('signale les blocs et éléments absents ou incompatibles', () => {
    const cv = withExperience()
    const blockId = cv.blocks[2].id
    const itemId = 'element-1'
    const incompatible = { ...createItem('skills'), id: itemId }
    expect(() => updateItem(cv, blockId, incompatible)).toThrow('Élément incompatible')
    expect(() => addItem(cv, 'absent')).toThrow('Bloc introuvable')
    for (const operation of [
      () => addItem(cv, cv.blocks[0].id),
      () => updateItem(cv, cv.blocks[1].id, incompatible),
      () => removeItem(cv, cv.blocks[0].id, itemId),
      () => duplicateItem(cv, cv.blocks[0].id, itemId),
      () => moveItem(cv, cv.blocks[1].id, itemId, 'up'),
    ]) expect(operation).toThrow('Type de bloc incompatible')
    for (const operation of [
      () => updateItem(cv, blockId, { ...incompatible, id: 'absent' }),
      () => removeItem(cv, blockId, 'absent'),
      () => duplicateItem(cv, blockId, 'absent'),
      () => moveItem(cv, blockId, 'absent', 'down'),
    ]) expect(operation).toThrow('Élément introuvable')
  })

  it('modifie les informations personnelles sans partager les données fournies', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-01-01T00:00:00.000Z'))
    const cv = createEmptyCv('CV', 'm1', 'fr')
    const basics = { name: { value: 'Camille', visible: false }, photo: { dataUrl: 'data:image/png;base64,abc', visible: true } }
    vi.setSystemTime(new Date('2026-01-02T00:00:00.000Z'))
    const result = updateBasics(cv, basics)
    basics.name.value = 'Autre'
    expect(result.basics.name).toEqual({ value: 'Camille', visible: false })
    expect(result.basics.photo.dataUrl).toBe('data:image/png;base64,abc')
    expect(result.basics.email).toEqual(cv.basics.email)
    expect(result.updatedAt).toBe('2026-01-02T00:00:00.000Z')
    expect(cv.basics.name.value).toBe('')
  })

  it('crée un CV sans bloc avec les champs et dates attendus', () => {
    const cv = createEmptyCv('Mon CV', 'm1', 'fr')
    expect(cv).toMatchObject({
      schemaVersion: 1, name: 'Mon CV', status: 'en-cours', templateId: 'm1',
      basics: { name: { value: '', visible: true }, photo: { dataUrl: null, visible: true } },
      blocks: [],
    })
    expect(new Date(cv.createdAt).toISOString()).toBe(cv.createdAt)
    expect(cv.updatedAt).toBe(cv.createdAt)
    expect(cv.id).not.toBe(createEmptyCv('Autre', 'm1', 'fr').id)
  })

  it('crée chaque type de bloc avec ses données et son titre', () => {
    for (const type of Object.keys(blockLabels) as BlockType[]) {
      const block = createBlock(type, 'main')
      expect(block).toMatchObject({ type, zone: 'main', title: blockLabels[type].title, visible: true })
      if (type === 'identity') expect(block).not.toHaveProperty('items')
      else if (type === 'summary' || type === 'free') expect(block).toHaveProperty('text', emptyRichText())
      else expect(block).toHaveProperty('items', [])
    }
    expect(createBlock('free', 'side').id).not.toBe(createBlock('free', 'side').id)
  })

  it('ajoute un bloc dans sa zone par défaut ou dans la zone demandée', () => {
    const cv = createEmptyCv('Mon CV', 'm1', 'fr')
    expect(addBlock(cv, 'skills').blocks.at(-1)).toMatchObject({ type: 'skills', zone: 'side' })
    expect(addBlock(cv, 'skills', 'main').blocks.at(-1)).toMatchObject({ type: 'skills', zone: 'main' })
    expect(cv.blocks).toHaveLength(0)
  })

  it('utilise les titres du CV pour chaque type de bloc', () => {
    const cv = createEmptyCv('CV', 'm1', 'en')
    for (const type of Object.keys(blockLabels) as BlockType[]) {
      expect(defaultBlockTitle(type, 'fr')).toBe(blockLabels[type].title)
      expect(createBlock(type, 'main', 'en').title).toBe(cvBlockTitles.en[type])
      expect(addBlock(cv, type).blocks[0].title).toBe(cvBlockTitles.en[type])
    }
  })

  it('change seulement les titres exactement identiques au titre par défaut', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-01-01T00:00:00.000Z'))
    const cv = withExperience()
    cv.blocks[2].title = 'Expériences professionnelles '
    const before = structuredClone(cv)
    vi.setSystemTime(new Date('2026-01-02T00:00:00.000Z'))
    const english = setLanguage(cv, 'en')
    expect(english).toMatchObject({ language: 'en', updatedAt: '2026-01-02T00:00:00.000Z' })
    expect(english.blocks.map((block) => block.title)).toEqual(['Identity', 'Profile', 'Expériences professionnelles '])
    expect(setLanguage(english, 'fr').blocks.map((block) => block.title))
      .toEqual(['Identité', 'Titre / Accroche', 'Expériences professionnelles '])
    expect(cv).toEqual(before)
  })

  it('propose les niveaux adaptés au type de bloc et à la langue', () => {
    expect(levelSuggestions('languages', 'fr')).toEqual(['Langue maternelle', 'Bilingue', 'Courant (C1)', 'Avancé (B2)', 'Intermédiaire (B1)', 'Notions (A2)'])
    expect(levelSuggestions('languages', 'en')).toEqual(['Native', 'Bilingual', 'Fluent (C1)', 'Advanced (B2)', 'Intermediate (B1)', 'Basic (A2)'])
    for (const type of ['skills', 'computerSkills'] as BlockType[]) {
      expect(levelSuggestions(type, 'fr')).toEqual(['Expert', 'Confirmé', 'Intermédiaire', 'Débutant'])
      expect(levelSuggestions(type, 'en')).toEqual(['Expert', 'Advanced', 'Intermediate', 'Beginner'])
    }
    expect(levelSuggestions('softSkills', 'en')).toEqual([])
  })

  it('refuse l’ajout ou la duplication d’une identité déjà présente', () => {
    const cv = withExperience()
    const identity = cv.blocks[0]
    identity.visible = false
    expect(addBlock(cv, 'identity')).toBe(cv)
    expect(addBlock(cv, 'identity', 'main')).toBe(cv)
    expect(duplicateBlock(cv, identity.id)).toBe(cv)
    expect(() => duplicateBlock(cv, 'absent')).toThrow('Bloc introuvable')
  })

  it('supprime uniquement le bloc demandé', () => {
    const cv = withExperience()
    const result = removeBlock(cv, cv.blocks[1].id)
    expect(result.blocks.map((block) => block.id)).toEqual([cv.blocks[0].id, cv.blocks[2].id])
    expect(cv.blocks).toHaveLength(3)
    expect(() => removeBlock(cv, 'absent')).toThrow('Bloc introuvable')
  })

  it('duplique le bloc juste après l’original avec de nouveaux identifiants', () => {
    const cv = withExperience()
    const original = cv.blocks[2]
    if (original.type !== 'experience') throw new Error('Type de bloc incorrect')
    const result = duplicateBlock(cv, original.id)
    const duplicate = result.blocks[3]
    if (duplicate.type !== 'experience') throw new Error('Type de bloc incorrect')
    expect(duplicate.id).not.toBe(original.id)
    expect(duplicate.items[0].id).not.toBe(original.items[0].id)
    expect(duplicate.items[0]).toMatchObject({ position: original.items[0].position, description: original.items[0].description })
    duplicate.items[0].description = richTextFromPlain('Modifié')
    expect(original.items[0].description).toEqual(richTextFromPlain('Description'))
    expect(cv.blocks).toHaveLength(3)
  })

  it('duplique un élément juste après son original sans partager sa description', () => {
    const cv = withExperience()
    const block = cv.blocks[2]
    if (block.type !== 'experience') throw new Error('Type de bloc incorrect')
    block.items.push({ ...structuredClone(block.items[0]), id: 'element-2' })
    const result = duplicateItem(cv, block.id, 'element-1')
    const copied = result.blocks[2]
    if (copied.type !== 'experience') throw new Error('Type de bloc incorrect')
    expect(copied.items.map((item) => item.id)).toEqual(['element-1', expect.any(String), 'element-2'])
    expect(copied.items[1].id).not.toBe('element-1')
    expect(copied.items[1].description).toEqual(block.items[0].description)
    copied.items[1].description.content.length = 0
    expect(copied.items[0].description).toEqual(richTextFromPlain('Description'))
    expect(block.items[0].description).toEqual(richTextFromPlain('Description'))
    expect(block.items).toHaveLength(2)
    expect(() => duplicateItem(cv, 'absent', 'element-1')).toThrow('Bloc introuvable')
  })

  it('déplace un bloc uniquement parmi les blocs de sa zone', () => {
    const cv = createEmptyCv('Mon CV', 'm1', 'fr')
    const first = createBlock('skills', 'side')
    const other = createBlock('free', 'main')
    const second = createBlock('languages', 'side')
    cv.blocks = [first, other, second]
    const moved = moveBlock(cv, first.id, 'down')
    expect(moved.blocks.map((block) => block.id)).toEqual([second.id, other.id, first.id])
    expect(moveBlock(moved, first.id, 'up').blocks.map((block) => block.id)).toEqual(cv.blocks.map((block) => block.id))
    expect(moveBlock(cv, first.id, 'up').blocks.map((block) => block.id)).toEqual(cv.blocks.map((block) => block.id))
    expect(moveBlock(cv, second.id, 'down').blocks.map((block) => block.id)).toEqual(cv.blocks.map((block) => block.id))
  })

  it('déplace un bloc à la position demandée dans une zone, y compris sa zone actuelle', () => {
    const cv = createEmptyCv('Mon CV', 'm1', 'fr')
    cv.blocks.push(createBlock('identity', 'side'), createBlock('summary', 'main'))
    const first = createBlock('skills', 'side')
    const second = createBlock('languages', 'side')
    cv.blocks.push(first, second)
    const moved = moveBlockToZone(cv, cv.blocks[1].id, 'side', 1)
    expect(moved.blocks.filter((block) => block.zone === 'side').map((block) => block.id))
      .toEqual([cv.blocks[0].id, cv.blocks[1].id, first.id, second.id])
    const reordered = moveBlockToZone(moved, second.id, 'side', 0)
    expect(reordered.blocks.filter((block) => block.zone === 'side')[0].id).toBe(second.id)
    expect(moveBlockToZone(cv, first.id, 'header', 0).blocks.at(-1)).toMatchObject({ id: first.id, zone: 'header' })
    expect(() => moveBlockToZone(cv, first.id, 'side', 3)).toThrow(RangeError)
  })

  it('remplace un bloc sans partager ses données avec le bloc fourni', () => {
    const cv = withExperience()
    const block = structuredClone(cv.blocks[2])
    if (block.type !== 'experience') throw new Error('Type de bloc incorrect')
    block.items[0].description = richTextFromPlain('Nouvelle description')
    const result = updateBlock(cv, block)
    block.items[0].description = richTextFromPlain('Autre modification')
    expect(result.blocks[2]).toMatchObject({ items: [{ description: richTextFromPlain('Nouvelle description') }] })
    expect(cv.blocks[2]).toMatchObject({ items: [{ description: richTextFromPlain('Description') }] })
  })

  it('change de modèle sans perdre de bloc ni de données et conserve les zones compatibles', () => {
    const cv = withExperience()
    cv.blocks.push(createBlock('skills', 'side'))
    const result = setTemplate(cv, 'm14')
    expect(result.blocks).toEqual(cv.blocks.map((block) => ({
      ...block, zone: block.zone === 'side' ? block.type === 'identity' ? 'header' : 'main' : block.zone,
    })))
    expect(result.templateId).toBe('m14')
    const banner = setTemplate(result, 'm16')
    expect(banner.blocks).toEqual(result.blocks.map((block) =>
      ({ ...block, zone: block.type === 'identity' ? 'header' : 'main' })))
    expect(cv.blocks[0].zone).toBe('side')
  })

  it('initialise les valeurs de mise en page selon le modèle', () => {
    const bands = { headerHeight: 8, topHeight: 6, bottomHeight: 10, footerHeight: 6 }
    expect(defaultLayout('m1')).toEqual({ columnSplit: 34, ...bands })
    expect(defaultLayout('m3')).toEqual({ columnSplit: 66, ...bands })
    expect(defaultLayout('m16')).toEqual({ columnSplit: 34, ...bands })
    expect(defaultLayout('m14')).toEqual({ columnSplit: 50, ...bands })
    expect(createEmptyCv('CV', 'm1', 'fr').layout).toEqual(defaultLayout('m1'))
    expect(createExampleCv('fr').layout).toEqual(defaultLayout('m1'))
  })

  it('borne les valeurs de mise en page sans modifier le CV', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-01-01T00:00:00.000Z'))
    const cv = createEmptyCv('CV', 'm1', 'fr')
    vi.setSystemTime(new Date('2026-01-02T00:00:00.000Z'))
    expect(setLayout(cv, { columnSplit: -5, headerHeight: 100 })).toMatchObject({
      layout: { columnSplit: 25, headerHeight: 60 }, updatedAt: '2026-01-02T00:00:00.000Z',
    })
    expect(setLayout(cv, { columnSplit: 99, headerHeight: 0 }).layout).toEqual({
      columnSplit: 75, headerHeight: 5, topHeight: 6, bottomHeight: 10, footerHeight: 6,
    })
    expect(setLayout(cv, { columnSplit: 55 }).layout).toEqual({
      columnSplit: 55, headerHeight: 8, topHeight: 6, bottomHeight: 10, footerHeight: 6,
    })
    expect(cv.layout).toEqual({
      columnSplit: 34, headerHeight: 8, topHeight: 6, bottomHeight: 10, footerHeight: 6,
    })
    expect(() => setLayout(cv, { columnSplit: Number.NaN })).toThrow(RangeError)
    // Les bandes d'un modèle laissent toujours au moins 30 % de la page aux colonnes
    const banded = createEmptyCv('CV', 'm22', 'fr')
    expect(setLayout(banded, { topHeight: 85 }).layout).toMatchObject({ headerHeight: 8, topHeight: 60 })
    expect(setLayout(setLayout(banded, { headerHeight: 40 }), { topHeight: 60 }).layout).toMatchObject({ headerHeight: 40, topHeight: 30 })
    const stacked = createEmptyCv('CV', 'm12', 'fr')
    expect(setLayout(stacked, { footerHeight: 85 }).layout).toMatchObject({ bottomHeight: 10, footerHeight: 60 })
  })

  it('réinitialise la mise en page lors du changement de modèle', () => {
    const cv = setLayout(createEmptyCv('CV', 'm1', 'fr'), { columnSplit: 70, headerHeight: 32 })
    expect(setTemplate(cv, 'm3').layout).toEqual(defaultLayout('m3'))
    expect(setTemplate(cv, 'm16').layout).toEqual(defaultLayout('m16'))
    expect(cv.layout).toEqual({
      columnSplit: 70, headerHeight: 32, topHeight: 6, bottomHeight: 10, footerHeight: 6,
    })
  })

  it('change le statut', () => {
    const cv = createEmptyCv('Mon CV', 'm1', 'fr')
    expect(setStatus(cv, 'termine').status).toBe('termine')
    expect(cv.status).toBe('en-cours')
  })

  it('renomme le CV', () => {
    const cv = createEmptyCv('Mon CV', 'm1', 'fr')
    expect(renameCv(cv, 'Nouveau nom').name).toBe('Nouveau nom')
    expect(cv.name).toBe('Mon CV')
  })

  it('duplique le CV indépendamment avec un nouveau nom, identifiant et statut', () => {
    const cv = setStatus(withExperience(), 'archive')
    const duplicate = duplicateCv(cv)
    expect(duplicate).toMatchObject({ name: 'Mon CV (copie)', status: 'en-cours', blocks: cv.blocks })
    expect(duplicate.id).not.toBe(cv.id)
    duplicate.basics.name.value = 'Autre'
    expect(cv.basics.name.value).toBe('')
    expect(duplicate.createdAt).toBe(duplicate.updatedAt)
  })

  it('crée une version dans une autre langue avec de nouveaux identifiants', () => {
    const cv = setStatus(withExperience(), 'archive')
    cv.blocks[1].title = 'Titre personnel'
    const before = structuredClone(cv)
    const copy = duplicateCvInLanguage(cv, 'en')
    expect(copy).toMatchObject({ name: 'Mon CV (EN)', status: 'en-cours', language: 'en' })
    expect(copy.id).not.toBe(cv.id)
    expect(copy.blocks.map((block) => block.title)).toEqual(['Identity', 'Titre personnel', 'Work Experience'])
    for (let index = 0; index < cv.blocks.length; index++) expect(copy.blocks[index].id).not.toBe(cv.blocks[index].id)
    const original = cv.blocks[2]
    const duplicated = copy.blocks[2]
    if (original.type !== 'experience' || duplicated.type !== 'experience') throw new Error('Type de bloc incorrect')
    expect(duplicated.items[0].id).not.toBe(original.items[0].id)
    expect(duplicated.items[0].description).toEqual(original.items[0].description)
    duplicated.items[0].position = 'Autre'
    expect(cv).toEqual(before)
    expect(duplicateCvInLanguage(copy, 'fr')).toMatchObject({ name: 'Mon CV (EN) (FR)', language: 'fr' })
  })

  it('ne modifie jamais le CV reçu et actualise la date de modification', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-01-01T00:00:00.000Z'))
    const cv = withExperience()
    const before = structuredClone(cv)
    const block = structuredClone(cv.blocks[2])
    vi.setSystemTime(new Date('2026-01-02T00:00:00.000Z'))
    const operations: (() => Cv)[] = [
      () => addBlock(cv, 'free'), () => removeBlock(cv, block.id),
      () => duplicateBlock(cv, block.id), () => moveBlock(cv, block.id, 'up'),
      () => moveBlockToZone(cv, block.id, 'side', 0), () => updateBlock(cv, block),
      () => setTemplate(cv, 'm14'), () => setStatus(cv, 'exporte'),
      () => renameCv(cv, 'Autre'), () => duplicateCv(cv),
    ]
    for (const operation of operations) {
      const result = operation()
      expect(result.updatedAt).toBe('2026-01-02T00:00:00.000Z')
      expect(result).not.toBe(cv)
      expect(cv).toEqual(before)
    }
  })
})

describe('Modèles et exemple', () => {
  it('définit une zone valide pour chaque type de bloc et chaque modèle', () => {
    for (const template of Object.values(templates)) {
      const zoneIds: ZoneId[] = templateZones(template).map((zone) => zone.id)
      for (const type of Object.keys(blockLabels) as BlockType[]) {
        expect(zoneIds).toContain(defaultZoneFor(template, type))
      }
    }
  })

  it('crée un exemple fictif avec des blocs remplis', () => {
    const cv = createExampleCv('fr')
    expect(cv.basics).toMatchObject({
      name: { value: 'Camille Exemple' }, label: { value: 'Chargée de projet numérique' },
      location: { value: 'Lyon' }, email: { value: 'camille@exemple.fr' },
    })
    expect(cv.blocks.some((block: Block) => 'items' in block && block.items.length > 0)).toBe(true)
    expect(cv.blocks.find((block) => block.type === 'experience')).toMatchObject({
      items: [{ description: { content: [{ type: 'bulletList' }] } }],
    })
    expect(cv.blocks.filter((block) => block.type === 'identity')).toHaveLength(1)
  })

  it('remplit intégralement l’exemple en anglais', () => {
    const cv = createExampleCv('en')
    expect(cv.name).toBe('Camille Example CV')
    expect(cv.basics).toMatchObject({ name: { value: 'Camille Example' }, label: { value: 'Digital Project Manager' }, location: { value: 'London' } })
    expect(cv.blocks.map((block) => block.title)).toEqual(['Identity', 'Profile', 'Work Experience', 'Education', 'Skills'])
    const summary = cv.blocks[1]
    const experience = cv.blocks[2]
    const education = cv.blocks[3]
    const skills = cv.blocks[4]
    if (summary.type !== 'summary' || experience.type !== 'experience' || education.type !== 'education' || skills.type !== 'skills') throw new Error('Type de bloc incorrect')
    expect(richTextToPlain(summary.text)).toBe('I coordinate useful and accessible digital projects.')
    expect(experience.items[0]).toMatchObject({ position: 'Digital Project Manager', organization: 'Example Association', location: 'London' })
    expect(richTextToPlain(experience.items[0].description)).toContain('Supporting teams.')
    expect(education.items[0]).toMatchObject({ degree: 'Master’s in Project Management', institution: 'Example University' })
    expect(richTextToPlain(education.items[0].description)).toBe('Training in project management.')
    expect(skills.items[0]).toMatchObject({ name: 'Project management', level: 'Advanced' })
    expect(richTextToPlain(skills.items[0].description)).toBe('Organisation and coordination.')
  })
})
