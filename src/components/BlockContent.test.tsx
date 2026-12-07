import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createBlock, createEmptyCv } from '../model/cv'
import { richTextFromPlain } from '../model/richText'
import { BlockContent } from './BlockContent'

describe('Contenu du CV', () => {
  it('affiche toutes les informations personnelles visibles', () => {
    const cv = createEmptyCv('CV', 'lateral-gauche', 'fr')
    cv.basics.name = { value: 'Camille', visible: true }
    cv.basics.label = { value: 'Développeuse', visible: false }
    cv.basics.email.value = 'camille@exemple.fr'
    const html = renderToStaticMarkup(<BlockContent block={createBlock('identity', 'side')} cv={cv} />)
    expect(html).toContain('Camille')
    expect(html).toContain('camille@exemple.fr')
    expect(html).not.toContain('Développeuse')
    expect(html).not.toContain('cv-block-title')
  })

  it('affiche le texte intégral et tous les éléments sans résumé', () => {
    const cv = createEmptyCv('CV', 'lateral-gauche', 'fr')
    const summary = createBlock('summary', 'main')
    if (summary.type !== 'summary') throw new Error('Type de bloc incorrect')
    summary.text = richTextFromPlain('Premier paragraphe\nDeuxième paragraphe')
    expect(renderToStaticMarkup(<BlockContent block={summary} cv={cv} />)).toContain('Deuxième paragraphe')
    const block = createBlock('skills', 'main')
    if (block.type !== 'skills') throw new Error('Type de bloc incorrect')
    block.items = Array.from({ length: 5 }, (_, i) => ({ id: `${i}`, name: `Compétence ${i}`, level: '', description: richTextFromPlain(`Description ${i}`) }))
    const html = renderToStaticMarkup(<BlockContent block={block} cv={cv} />)
    expect(html).toContain('Compétence 4')
    expect(html).toContain('Description 4')
    expect(html).not.toContain('+ 1 autres')
  })

  it('montre le message vide si aucun contenu n’est renseigné', () => {
    const cv = createEmptyCv('CV', 'lateral-gauche', 'fr')
    expect(renderToStaticMarkup(<BlockContent block={createBlock('summary', 'main')} cv={cv} />)).toContain('Vide : clique')
  })

  it('affiche la naissance et les périodes dans la langue du CV', () => {
    const cv = createEmptyCv('CV', 'lateral-gauche', 'en')
    cv.basics.birthDate.value = '1990-03-12'
    const identity = createBlock('identity', 'side')
    expect(renderToStaticMarkup(<BlockContent block={identity} cv={cv} />)).toContain('12 March 1990')
    cv.basics.birthDate.value = 'age:35'
    expect(renderToStaticMarkup(<BlockContent block={identity} cv={cv} />)).toContain('35 years old')
    cv.basics.birthDate.value = 'Printemps 1990'
    expect(renderToStaticMarkup(<BlockContent block={identity} cv={cv} />)).toContain('Printemps 1990')
    const experience = createBlock('experience', 'main')
    if (experience.type !== 'experience') throw new Error('Type de bloc incorrect')
    experience.items.push({ id: 'e', position: 'Developer', organization: '', location: '',
      startDate: '2022-03', endDate: '', current: true, description: richTextFromPlain('') })
    expect(renderToStaticMarkup(<BlockContent block={experience} cv={cv} />)).toContain('Mar 2022 – Present')
  })
})
