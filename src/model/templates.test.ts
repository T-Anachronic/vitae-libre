import { describe, expect, it } from 'vitest'
import { defaultZoneFor, isFirstPageOnly, templateList, templateZones, templates } from './templates'
import type { BlockType } from './types'
import { setTemplate } from './cv'
import { createExampleCv } from './example'

describe('modèles structurés', () => {
  it('définit 31 modèles avec des identifiants et numéros uniques', () => {
    expect(templateList).toHaveLength(31)
    expect(new Set(templateList.map((template) => template.id)).size).toBe(31)
    expect(new Set(templateList.map((template) => template.number)).size).toBe(31)
    expect(templateList.map((template) => template.number)).toEqual(
      Array.from({ length: 31 }, (_, index) => index + 1))
  })

  it('ne place jamais plus de deux zones côte à côte', () => {
    for (const template of templateList) {
      expect(templateZones(template).filter((zone) =>
        zone.id === 'side' || zone.id === 'main' || zone.id === 'col1' || zone.id === 'col2').length).toBeLessThanOrEqual(2)
    }
  })

  it('place les types dans une zone existante', () => {
    const types: BlockType[] = ['identity', 'summary', 'experience', 'volunteer', 'education', 'certificates',
      'skills', 'computerSkills', 'softSkills', 'languages', 'awards', 'references', 'interests', 'free']
    for (const template of templateList) {
      const ids = templateZones(template).map((zone) => zone.id)
      for (const type of types) expect(ids).toContain(defaultZoneFor(template, type))
    }
  })
})

describe('modèles avec bas en 2 colonnes', () => {
  it('coupe le bas en deux zones et range les blocs comme un CV classique', () => {
    const template = templates.m28
    expect(templateZones(template).map((zone) => zone.id)).toEqual(['header', 'top', 'main', 'bottom', 'bottom2'])
    expect(defaultZoneFor(template, 'identity')).toBe('header')
    expect(defaultZoneFor(template, 'summary')).toBe('top')
    expect(defaultZoneFor(template, 'experience')).toBe('main')
    expect(defaultZoneFor(template, 'skills')).toBe('bottom')
    expect(defaultZoneFor(template, 'languages')).toBe('bottom2')
    expect(isFirstPageOnly('bottom2')).toBe(true)
    expect(templates.m29.photo).toBe('right')
    expect(templates.m30.photo).toBe('none')
    expect(templateZones(templates.m31).map((zone) => zone.id)).toContain('footer')
  })

  it('range tous les blocs à leur place en passant à un modèle avec bas en 2 colonnes', () => {
    const cv = setTemplate(createExampleCv('fr'), 'm28')
    const zoneOf = (type: string) => cv.blocks.find((block) => block.type === type)?.zone
    expect(zoneOf('summary')).toBe('top')
    expect(zoneOf('experience')).toBe('main')
    expect(zoneOf('education')).toBe('main')
  })
})
