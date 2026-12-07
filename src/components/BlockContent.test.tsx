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
    const html = renderToStaticMarkup(<BlockContent block={cv.blocks[0]} cv={cv} />)
    expect(html).toContain('Camille')
    expect(html).toContain('camille@exemple.fr')
    expect(html).not.toContain('Développeuse')
  })

  it('affiche le texte intégral et tous les éléments sans résumé', () => {
    const cv = createEmptyCv('CV', 'lateral-gauche', 'fr')
    const summary = cv.blocks[1]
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
    expect(renderToStaticMarkup(<BlockContent block={cv.blocks[1]} cv={cv} />)).toContain('Vide : clique')
  })
})
