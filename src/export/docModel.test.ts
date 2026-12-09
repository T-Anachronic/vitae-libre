import { describe, expect, it } from 'vitest'
import { createBlock, setTemplate } from '../model/cv'
import { createExampleCv } from '../model/example'
import { cvToDocModel } from './docModel'

describe('modèle intermédiaire Word', () => {
  it('omet un bloc masqué', () => {
    const cv = createExampleCv('fr')
    cv.blocks[1].visible = false
    const blocks = cvToDocModel(cv).zones.flatMap((zone) => zone.blocks)
    expect(blocks.some((block) => block.kind === 'rich' && block.title === cv.blocks[1].title)).toBe(false)
  })

  it('omet un champ masqué', () => {
    const cv = createExampleCv('fr')
    cv.basics.email.visible = false
    const identity = cvToDocModel(cv).zones.flatMap((zone) => zone.blocks).find((block) => block.kind === 'identity')
    expect(identity?.kind === 'identity' && identity.fields.some((field) => field.text === cv.basics.email.value)).toBe(false)
  })

  it('ne donne pas de titre au bloc identité', () => {
    const block = cvToDocModel(createExampleCv('fr')).zones.flatMap((zone) => zone.blocks).find((item) => item.kind === 'identity')
    expect(block).toBeDefined()
    expect(block).not.toHaveProperty('title')
  })

  it('formate la période en anglais', () => {
    const cv = createExampleCv('en')
    const block = cvToDocModel(cv).zones.flatMap((zone) => zone.blocks).find((item) =>
      item.kind === 'items' && item.items.some((entry) => entry.period))
    expect(block?.kind === 'items' && block.items[0].period).toBe('Since Sept 2021')
  })

  it('conserve le niveau sans ajouter de tiret', () => {
    const cv = createExampleCv('fr')
    const skills = createBlock('skills', 'side', 'fr')
    if (skills.type === 'skills') {
      skills.items = [{
        id: 'level',
        name: 'Cuisine',
        level: 'Expert',
        description: { type: 'doc', content: [{ type: 'paragraph' }] },
      }]
    }
    cv.blocks.push(skills)
    const block = cvToDocModel(cv).zones.flatMap((zone) => zone.blocks).find((item) =>
      item.kind === 'items' && item.items.some((entry) => entry.level === 'Expert'))
    expect(block?.kind === 'items' && block.items.at(-1)?.level).toBe('Expert')
    expect(block?.kind === 'items' && block.items.at(-1)?.title).toBe('Cuisine')
    expect(block?.kind === 'items' && block.items.at(-1)?.subtitle).toBeUndefined()
  })

  it('décrit un modèle avec bandeau et pied', () => {
    const model = cvToDocModel(setTemplate(createExampleCv('fr'), 'm15'))
    expect(model.zones.map((zone) => zone.id)).toEqual(['header', 'main', 'footer'])
  })

  it('décrit une colonne étroite pleine hauteur avec son bandeau', () => {
    const model = cvToDocModel(setTemplate(createExampleCv('fr'), 'm25'))
    expect(model.zones.map((zone) => zone.id)).toEqual(['header', 'side', 'main', 'footer'])
  })
})
