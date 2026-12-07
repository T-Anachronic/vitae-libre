import { addBlock, duplicateBlock, moveBlock, moveBlockToZone, removeBlock, setLayout, updateBlock } from '../model/cv'
import type { Block, BlockType, Cv, CvLayout, ZoneId } from '../model/types'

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
  | { type: 'setLayout'; layout: Partial<CvLayout> }

export function cvReducer(state: CvState, action: CvAction): CvState {
  switch (action.type) {
    case 'add': {
      const cv = addBlock(state.cv, action.blockType, action.zone)
      return { cv, selectedBlockId: cv.blocks[cv.blocks.length - 1].id, editingBlockId: null }
    }
    case 'addAt': {
      const cv = addBlock(state.cv, action.blockType, action.zone)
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
    case 'setLayout':
      return { ...state, cv: setLayout(state.cv, action.layout) }
  }
}
