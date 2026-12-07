import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { RichText } from '../model/richText'
import { RichTextView } from './RichTextView'

describe('RichTextView', () => {
  it('affiche la mise en forme, les listes et les liens autorisés', () => {
    const value: RichText = {
      type: 'doc',
      content: [
        { type: 'paragraph', content: [
          { type: 'text', text: 'Bonjour', marks: [{ type: 'bold' }, { type: 'italic' }, { type: 'underline' }] },
          { type: 'hardBreak' },
          { type: 'text', text: 'Site', marks: [{ type: 'link', attrs: { href: 'https://exemple.fr' } }] },
        ] },
        { type: 'orderedList', attrs: { start: 3 }, content: [{ type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Élément' }] }] }] },
      ],
    }
    const html = renderToStaticMarkup(<RichTextView value={value} />)
    expect(html).toContain('<u><em><strong>Bonjour</strong></em></u><br/>')
    expect(html).toContain('<a href="https://exemple.fr" target="_blank" rel="noopener noreferrer">Site</a>')
    expect(html).toContain('<ol start="3"><li><p>Élément</p></li></ol>')
  })

  it('écarte les liens dangereux et échappe le texte même avec des données incorrectes', () => {
    const value = {
      type: 'doc',
      content: [{ type: 'paragraph', content: [
        { type: 'text', text: '<script>danger</script>', marks: [{ type: 'link', attrs: { href: 'javascript:alert(1)' } }] },
        { type: 'text', text: 'Autre', marks: [{ type: 'link', attrs: { href: 'data:text/html,abc' } }] },
      ] }],
    } as RichText
    const html = renderToStaticMarkup(<RichTextView value={value} />)
    expect(html).toContain('&lt;script&gt;danger&lt;/script&gt;Autre')
    expect(html).not.toContain('<a ')
  })
})
