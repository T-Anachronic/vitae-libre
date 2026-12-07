import { describe, expect, it } from 'vitest'
import { createBlock, createEmptyCv } from '../model/cv'
import { blockPreview } from './pageUtils'

describe('Aperçu des blocs', () => {
  it('ne montre que le nom et le poste visibles de l’identité', () => {
    const cv = createEmptyCv('CV')
    cv.basics.name = { value: 'Camille', visible: true }
    cv.basics.label = { value: 'Développeuse', visible: false }
    cv.basics.email.value = 'camille@exemple.fr'
    expect(blockPreview(cv.blocks[0], cv)).toEqual(['Camille'])
    cv.basics.name.visible = false
    expect(blockPreview(cv.blocks[0], cv)).toEqual([])
  })

  it('restitue le texte ou indique un contenu vide', () => {
    const cv = createEmptyCv('CV')
    const summary = cv.blocks[1]
    if (summary.type !== 'summary') throw new Error('Type de bloc incorrect')
    expect(blockPreview(summary, cv)).toEqual([])
    summary.text = '  Une présentation\nsur deux lignes.  '
    expect(blockPreview(summary, cv)).toEqual(['Une présentation\nsur deux lignes.'])
  })

  it('présente les éléments de liste remplis sans exposer leurs identifiants', () => {
    const cv = createEmptyCv('CV')
    const block = createBlock('experience', 'main')
    if (block.type !== 'experience') throw new Error('Type de bloc incorrect')
    block.items = [
      { id: 'secret-id', position: 'Chargée de projet', organization: 'Agence X', location: '', startDate: '', endDate: '', current: false, description: '' },
      { id: 'other-id', position: '', organization: '', location: '', startDate: '', endDate: '', current: false, description: 'Mission bénévole' },
      { id: 'empty-id', position: '', organization: '', location: '', startDate: '', endDate: '', current: false, description: '' },
    ]
    expect(blockPreview(block, cv)).toEqual(['Chargée de projet · Agence X', 'Mission bénévole'])
  })
})
