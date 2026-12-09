import { addBlock, addItem, duplicateBlock, duplicateItem, moveBlock, moveBlockToZone, moveItem, removeBlock, removeItem, renameCv, setLanguage, setStatus, setLayout, setTemplate, updateBasics, updateBlock, updateItem } from '../model/cv'
import type { BlockItem } from '../model/cv'
import type { Basics, Block, BlockType, Cv, CvLanguage, CvLayout, CvStatus, TemplateId, ZoneId } from '../model/types'

export type CvState = {
  cv: Cv
  selectedBlockId: string | null
  editingBlockId: string | null
}

export type CvAction =
  | { type: 'add'; blockType: BlockType; zone?: ZoneId }
  | { type: 'addAt'; blockType: BlockType; zone: ZoneId; index: number }
  | { type: 'moveTo'; blockId: string; zone: ZoneId; index: number }
  | { type: 'remove'; blockId: string }
  | { type: 'duplicate'; blockId: string }
  | { type: 'move'; blockId: string; direction: 'up' | 'down' }
  | { type: 'toggleVisibility'; blockId: string }
  | { type: 'toggleOpen'; blockId: string }
  | { type: 'select'; blockId: string | null }
  | { type: 'openEditor'; blockId: string }
  | { type: 'closeEditor' }
  | { type: 'update'; block: Block }
  | { type: 'addItem'; blockId: string }
  | { type: 'updateItem'; blockId: string; item: BlockItem }
  | { type: 'removeItem'; blockId: string; itemId: string }
  | { type: 'duplicateItem'; blockId: string; itemId: string }
  | { type: 'moveItem'; blockId: string; itemId: string; direction: 'up' | 'down' }
  | { type: 'updateBasics'; basics: Partial<Basics> }
  | { type: 'setLayout'; layout: Partial<CvLayout> }
  | { type: 'setTemplate'; templateId: TemplateId }
  | { type: 'setLanguage'; language: CvLanguage }
  | { type: 'rename'; name: string }
  | { type: 'setStatus'; status: CvStatus }

export function cvReducer(state: CvState, action: CvAction): CvState {
  switch (action.type) {
    case 'add': {
      const cv = addBlock(state.cv, action.blockType, action.zone)
      if (cv === state.cv) return state
      return { cv, selectedBlockId: cv.blocks[cv.blocks.length - 1].id, editingBlockId: null }
    }
    case 'addAt': {
      const cv = addBlock(state.cv, action.blockType, action.zone)
      if (cv === state.cv) return state
      const selectedBlockId = cv.blocks[cv.blocks.length - 1].id
      return { cv: moveBlockToZone(cv, selectedBlockId, action.zone, action.index), selectedBlockId, editingBlockId: null }
    }
    case 'moveTo':
      return {
        ...state,
        cv: moveBlockToZone(state.cv, action.blockId, action.zone, action.index),
        selectedBlockId: action.blockId,
        editingBlockId: state.editingBlockId === action.blockId ? state.editingBlockId : null,
      }
    case 'remove':
      return {
        cv: removeBlock(state.cv, action.blockId),
        selectedBlockId: null,
        editingBlockId: null,
      }
    case 'duplicate': {
      const index = state.cv.blocks.findIndex((block) => block.id === action.blockId)
      const cv = duplicateBlock(state.cv, action.blockId)
      if (cv === state.cv) return state
      return { cv, selectedBlockId: cv.blocks[index + 1].id, editingBlockId: null }
    }
    case 'move':
      return { ...state, cv: moveBlock(state.cv, action.blockId, action.direction) }
    case 'toggleVisibility': {
      const block = state.cv.blocks.find((item) => item.id === action.blockId)
      if (!block) throw new Error(`Bloc introuvable : ${action.blockId}`)
      return { ...state, cv: updateBlock(state.cv, { ...block, visible: !block.visible }) }
    }
    case 'toggleOpen':
      return { ...state, selectedBlockId: state.selectedBlockId === action.blockId ? null : action.blockId, editingBlockId: null }
    case 'select':
      return { ...state, selectedBlockId: action.blockId, editingBlockId: state.editingBlockId === action.blockId ? state.editingBlockId : null }
    case 'openEditor':
      if (!state.cv.blocks.some((block) => block.id === action.blockId)) throw new Error(`Bloc introuvable : ${action.blockId}`)
      return { ...state, selectedBlockId: action.blockId, editingBlockId: action.blockId }
    case 'closeEditor':
      return { ...state, editingBlockId: null }
    case 'update':
      return { ...state, cv: updateBlock(state.cv, action.block) }
    case 'addItem':
      return { ...state, cv: addItem(state.cv, action.blockId) }
    case 'updateItem':
      return { ...state, cv: updateItem(state.cv, action.blockId, action.item) }
    case 'removeItem':
      return { ...state, cv: removeItem(state.cv, action.blockId, action.itemId) }
    case 'duplicateItem':
      return { ...state, cv: duplicateItem(state.cv, action.blockId, action.itemId) }
    case 'moveItem':
      return { ...state, cv: moveItem(state.cv, action.blockId, action.itemId, action.direction) }
    case 'updateBasics':
      return { ...state, cv: updateBasics(state.cv, action.basics) }
    case 'setLayout':
      return { ...state, cv: setLayout(state.cv, action.layout) }
    case 'setTemplate':
      return { ...state, cv: setTemplate(state.cv, action.templateId), editingBlockId: null }
    case 'setLanguage':
      return { ...state, cv: setLanguage(state.cv, action.language) }
    case 'setStatus':
      return { ...state, cv: setStatus(state.cv, action.status) }
    case 'rename':
      return { ...state, cv: renameCv(state.cv, action.name) }
  }
}
