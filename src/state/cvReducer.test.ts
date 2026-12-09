import { describe, expect, it } from 'vitest'
import { createExampleCv } from '../model/example'
import { createEmptyCv } from '../model/cv'
import { cvReducer } from './cvReducer'
import type { CvState } from './cvReducer'

function initialState(): CvState {
  return { cv: createExampleCv('fr'), selectedBlockId: null, editingBlockId: null }
}

describe('Gestion de l’éditeur', () => {
  it('change la langue sans fermer le panneau et utilise la nouvelle langue pour les blocs ajoutés', () => {
    const state = initialState()
    const opened = cvReducer(state, { type: 'openEditor', blockId: state.cv.blocks[1].id })
    const result = cvReducer(opened, { type: 'setLanguage', language: 'en' })
    expect(result.cv.language).toBe('en')
    expect(result.cv.blocks[1].title).toBe('Profile')
    expect(result.editingBlockId).toBe(opened.editingBlockId)
    expect(result.selectedBlockId).toBe(opened.selectedBlockId)
    expect(cvReducer(result, { type: 'addAt', blockType: 'languages', zone: 'side', index: 0 }).cv.blocks.find((block) => block.type === 'languages')?.title).toBe('Languages')
    expect(state.cv.language).toBe('fr')
  })

  it('duplique un élément sans fermer le panneau', () => {
    const state = initialState()
    const block = state.cv.blocks.find((candidate) => candidate.type === 'experience')
    if (!block || block.type !== 'experience') throw new Error('Bloc expérience introuvable')
    const opened = cvReducer(state, { type: 'openEditor', blockId: block.id })
    const result = cvReducer(opened, { type: 'duplicateItem', blockId: block.id, itemId: block.items[0].id })
    const resultBlock = result.cv.blocks.find((candidate) => candidate.id === block.id)
    if (!resultBlock || resultBlock.type !== 'experience') throw new Error('Bloc expérience introuvable')
    expect(resultBlock.items).toHaveLength(2)
    expect(resultBlock.items[1]).toEqual({ ...block.items[0], id: expect.any(String) })
    expect(resultBlock.items[1].id).not.toBe(block.items[0].id)
    expect(result.editingBlockId).toBe(block.id)
    expect(result.selectedBlockId).toBe(block.id)
    expect(block.items).toHaveLength(1)
  })

  it('gère les éléments sans fermer le panneau ni changer la sélection', () => {
    const state = initialState()
    const block = state.cv.blocks.find((candidate) => candidate.type === 'experience')
    if (!block || block.type !== 'experience') throw new Error('Bloc expérience introuvable')
    const opened = cvReducer(state, { type: 'openEditor', blockId: block.id })
    const added = cvReducer(opened, { type: 'addItem', blockId: block.id })
    const addedBlock = added.cv.blocks.find((candidate) => candidate.id === block.id)
    if (!addedBlock || addedBlock.type !== 'experience') throw new Error('Bloc expérience introuvable')
    const item = { ...addedBlock.items[addedBlock.items.length - 1], position: 'Poste ajouté' }
    const updated = cvReducer(added, { type: 'updateItem', blockId: block.id, item })
    const moved = cvReducer(updated, { type: 'moveItem', blockId: block.id, itemId: item.id, direction: 'up' })
    const movedBlock = moved.cv.blocks.find((candidate) => candidate.id === block.id)
    if (!movedBlock || movedBlock.type !== 'experience') throw new Error('Bloc expérience introuvable')
    expect(movedBlock.items.at(-2)).toMatchObject({ id: item.id, position: 'Poste ajouté' })
    const removed = cvReducer(moved, { type: 'removeItem', blockId: block.id, itemId: item.id })
    expect(removed.cv.blocks.find((candidate) => candidate.id === block.id)).toMatchObject({ items: block.items })
    for (const result of [added, updated, moved, removed]) {
      expect(result.selectedBlockId).toBe(block.id)
      expect(result.editingBlockId).toBe(block.id)
    }
    expect(state.cv.blocks.find((candidate) => candidate.id === block.id)).toEqual(block)
    expect(() => cvReducer(opened, { type: 'removeItem', blockId: block.id, itemId: 'absent' })).toThrow('Élément introuvable')
  })

  it('modifie les informations personnelles en conservant la sélection et le panneau', () => {
    const state = initialState()
    const opened = cvReducer(state, { type: 'openEditor', blockId: state.cv.blocks[0].id })
    const result = cvReducer(opened, { type: 'updateBasics', basics: { name: { value: 'Alex', visible: false } } })
    expect(result.cv.basics.name).toEqual({ value: 'Alex', visible: false })
    expect(result.cv.basics.email).toEqual(state.cv.basics.email)
    expect(result.editingBlockId).toBe(opened.editingBlockId)
    expect(result.selectedBlockId).toBe(opened.selectedBlockId)
    expect(state.cv.basics.name.value).not.toBe('Alex')
  })

  it('ajoute et sélectionne un bloc dans sa zone par défaut ou une zone demandée', () => {
    const state = initialState()
    const result = cvReducer(state, { type: 'add', blockType: 'languages' })
    const added = result.cv.blocks.at(-1)
    expect(added).toMatchObject({ type: 'languages', zone: 'side' })
    expect(result.selectedBlockId).toBe(added?.id)
    const customZone = cvReducer(state, { type: 'add', blockType: 'languages', zone: 'main' })
    expect(customZone.cv.blocks.at(-1)).toMatchObject({ type: 'languages', zone: 'main' })
    expect(customZone.selectedBlockId).toBe(customZone.cv.blocks.at(-1)?.id)
    const withEditor = cvReducer(state, { type: 'openEditor', blockId: state.cv.blocks[0].id })
    expect(cvReducer(withEditor, { type: 'add', blockType: 'languages' }).editingBlockId).toBeNull()
    expect(state.cv.blocks).toHaveLength(5)
  })

  it('ajoute un bloc à la position demandée et ferme le panneau', () => {
    const state = initialState()
    const side = state.cv.blocks.filter((block) => block.zone === 'side')
    const result = cvReducer({ ...state, editingBlockId: side[0].id }, { type: 'addAt', blockType: 'free', zone: 'side', index: 1 })
    const blocks = result.cv.blocks.filter((block) => block.zone === 'side')
    expect(blocks.map((block) => block.id)).toEqual([side[0].id, result.selectedBlockId, side[1].id])
    expect(blocks[1].type).toBe('free')
    expect(result.editingBlockId).toBeNull()
    expect(state.cv.blocks).toHaveLength(5)
  })

  it('refuse un deuxième bloc Identité sans modifier la sélection ou le panneau', () => {
    const state = initialState()
    const identity = state.cv.blocks.find((block) => block.type === 'identity')
    if (!identity) throw new Error('Bloc identité introuvable')
    const opened = cvReducer(state, { type: 'openEditor', blockId: identity.id })
    expect(cvReducer(opened, { type: 'add', blockType: 'identity' })).toBe(opened)
    expect(cvReducer(opened, { type: 'addAt', blockType: 'identity', zone: 'main', index: 0 })).toBe(opened)
    expect(cvReducer(opened, { type: 'duplicate', blockId: identity.id })).toBe(opened)
    const removed = cvReducer(opened, { type: 'remove', blockId: identity.id })
    const added = cvReducer(removed, { type: 'addAt', blockType: 'identity', zone: 'main', index: 0 })
    expect(added.cv.blocks.filter((block) => block.type === 'identity')).toHaveLength(1)
    expect(added.cv.blocks.find((block) => block.type === 'identity')?.zone).toBe('main')
    const empty = { cv: createEmptyCv('CV', 'm1', 'fr'), selectedBlockId: null, editingBlockId: null }
    expect(cvReducer(empty, { type: 'add', blockType: 'identity' }).cv.blocks).toHaveLength(1)
  })

  it('déplace un bloc vers une autre zone à la position demandée', () => {
    const state = initialState()
    const block = state.cv.blocks[0]
    const main = state.cv.blocks.filter((item) => item.zone === 'main')
    const result = cvReducer(state, { type: 'moveTo', blockId: block.id, zone: 'main', index: 1 })
    expect(result.cv.blocks.filter((item) => item.zone === 'main').map((item) => item.id))
      .toEqual([main[0].id, block.id, main[1].id, main[2].id])
    expect(result.selectedBlockId).toBe(block.id)
    expect(state.cv.blocks[0].zone).toBe('side')
  })

  it('réordonne un bloc dans sa zone et ferme le panneau d’un autre bloc', () => {
    const state = initialState()
    const main = state.cv.blocks.filter((item) => item.zone === 'main')
    const opened = cvReducer(state, { type: 'openEditor', blockId: state.cv.blocks[0].id })
    const result = cvReducer(opened, { type: 'moveTo', blockId: main[0].id, zone: 'main', index: 2 })
    expect(result.cv.blocks.filter((item) => item.zone === 'main').map((item) => item.id))
      .toEqual([main[1].id, main[2].id, main[0].id])
    expect(result.editingBlockId).toBeNull()
  })

  it('supprime le bloc et ferme son formulaire', () => {
    const state = initialState()
    const id = state.cv.blocks[0].id
    const result = cvReducer({ ...state, selectedBlockId: id }, { type: 'remove', blockId: id })
    expect(result.cv.blocks.some((block) => block.id === id)).toBe(false)
    expect(result.selectedBlockId).toBeNull()
    expect(state.cv.blocks).toHaveLength(5)
  })

  it('duplique et sélectionne la copie sans modifier l’original', () => {
    const state = initialState()
    const block = state.cv.blocks[1]
    const result = cvReducer(state, { type: 'duplicate', blockId: block.id })
    expect(result.cv.blocks[2]).toMatchObject({ type: block.type, title: block.title })
    expect(result.cv.blocks[2].id).not.toBe(block.id)
    expect(result.selectedBlockId).toBe(result.cv.blocks[2].id)
    expect(state.cv.blocks).toHaveLength(5)
  })

  it('déplace un bloc dans sa zone', () => {
    const state = initialState()
    const sideBlocks = state.cv.blocks.filter((block) => block.zone === 'side')
    const result = cvReducer(state, { type: 'move', blockId: sideBlocks[1].id, direction: 'up' })
    expect(result.cv.blocks.filter((block) => block.zone === 'side').map((block) => block.id))
      .toEqual([sideBlocks[1].id, sideBlocks[0].id])
    expect(state.cv.blocks.filter((block) => block.zone === 'side')).toEqual(sideBlocks)
  })

  it('masque puis affiche un bloc', () => {
    const state = initialState()
    const id = state.cv.blocks[0].id
    const hidden = cvReducer(state, { type: 'toggleVisibility', blockId: id })
    expect(hidden.cv.blocks[0].visible).toBe(false)
    expect(state.cv.blocks[0].visible).toBe(true)
    const visible = cvReducer(hidden, { type: 'toggleVisibility', blockId: id })
    expect(visible.cv.blocks[0].visible).toBe(true)
    expect(() => cvReducer(state, { type: 'toggleVisibility', blockId: 'absent' })).toThrow('Bloc introuvable')
  })

  it('ouvre un seul bloc à la fois et le referme', () => {
    const state = initialState()
    const first = state.cv.blocks[0].id
    const second = state.cv.blocks[1].id
    const opened = cvReducer(state, { type: 'toggleOpen', blockId: first })
    const switched = cvReducer(opened, { type: 'toggleOpen', blockId: second })
    expect(opened.selectedBlockId).toBe(first)
    expect(switched.selectedBlockId).toBe(second)
    expect(cvReducer(switched, { type: 'toggleOpen', blockId: second }).selectedBlockId).toBeNull()
    expect(state.selectedBlockId).toBeNull()
  })

  it('sélectionne et désélectionne explicitement un bloc', () => {
    const state = initialState()
    const id = state.cv.blocks[0].id
    const selected = cvReducer(state, { type: 'select', blockId: id })
    expect(selected.selectedBlockId).toBe(id)
    expect(cvReducer(selected, { type: 'select', blockId: id }).selectedBlockId).toBe(id)
    expect(cvReducer(selected, { type: 'select', blockId: null }).selectedBlockId).toBeNull()
    expect(state.selectedBlockId).toBeNull()
  })

  it('ouvre le panneau de modification et sélectionne le bloc', () => {
    const state = initialState()
    const id = state.cv.blocks[0].id
    const opened = cvReducer(state, { type: 'openEditor', blockId: id })
    expect(opened.editingBlockId).toBe(id)
    expect(opened.selectedBlockId).toBe(id)
    expect(() => cvReducer(state, { type: 'openEditor', blockId: 'absent' })).toThrow('Bloc introuvable')
  })

  it('ferme le panneau sans désélectionner le bloc', () => {
    const state = initialState()
    const id = state.cv.blocks[0].id
    const opened = cvReducer(state, { type: 'openEditor', blockId: id })
    const closed = cvReducer(opened, { type: 'closeEditor' })
    expect(closed.editingBlockId).toBeNull()
    expect(closed.selectedBlockId).toBe(id)
  })

  it('enregistre un bloc en conservant le panneau ouvert', () => {
    const state = initialState()
    const block = { ...state.cv.blocks[0], title: 'Nouveau titre', visible: false }
    const opened = cvReducer(state, { type: 'openEditor', blockId: block.id })
    const result = cvReducer(opened, { type: 'update', block })
    expect(result.cv.blocks[0]).toMatchObject({ title: 'Nouveau titre', visible: false })
    expect(result.editingBlockId).toBe(block.id)
    expect(state.cv.blocks[0].title).not.toBe('Nouveau titre')
  })

  it('modifie la mise en page en appliquant les bornes', () => {
    const state = initialState()
    const result = cvReducer(state, { type: 'setLayout', layout: { columnSplit: 100 } })
    expect(result.cv.layout).toEqual({
      columnSplit: 90, headerHeight: 18, topHeight: 14, bottomHeight: 22, footerHeight: 12,
    })
    expect(state.cv.layout.columnSplit).toBe(34)
  })
})
