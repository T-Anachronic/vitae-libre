import { describe, expect, it } from 'vitest'
import { emptyRichText, isRichTextEmpty, richTextFromPlain, richTextToPlain, sanitizeRichText } from './richText'

describe('Texte enrichi', () => {
  it('convertit chaque ligne en paragraphe, y compris les lignes vides', () => {
    const doc = richTextFromPlain('Bonjour\r\n\nFin\r')
    expect(doc.content).toHaveLength(4)
    expect(richTextToPlain(doc)).toBe('Bonjour\n\nFin\n')
    expect(isRichTextEmpty(emptyRichText())).toBe(true)
    expect(isRichTextEmpty(richTextFromPlain(' \n\t'))).toBe(true)
    expect(isRichTextEmpty(doc)).toBe(false)
  })

  it('conserve les listes imbriquées, les sauts de ligne et les marques autorisées', () => {
    const input = {
      type: 'doc', content: [{
        type: 'orderedList', attrs: { start: 3, autre: 'à supprimer' }, content: [{
          type: 'listItem', content: [
            { type: 'paragraph', content: [
              { type: 'text', text: 'Premier', marks: [
                { type: 'bold' }, { type: 'italic' }, { type: 'underline' },
                { type: 'link', attrs: { href: 'https://exemple.fr', target: '_blank' } },
              ] },
              { type: 'hardBreak' }, { type: 'text', text: 'Suite' },
            ] },
            { type: 'bulletList', content: [{ type: 'listItem', content: [
              { type: 'paragraph', content: [{ type: 'text', text: 'Enfant' }] },
            ] }] },
          ],
        }],
      }],
    }
    const result = sanitizeRichText(input)
    expect(result).toEqual({ type: 'doc', content: [{
      type: 'orderedList', attrs: { start: 3 }, content: [{
        type: 'listItem', content: [
          { type: 'paragraph', content: [
            { type: 'text', text: 'Premier', marks: [
              { type: 'bold' }, { type: 'italic' }, { type: 'underline' },
              { type: 'link', attrs: { href: 'https://exemple.fr' } },
            ] },
            { type: 'hardBreak' }, { type: 'text', text: 'Suite' },
          ] },
          { type: 'bulletList', content: [{ type: 'listItem', content: [
            { type: 'paragraph', content: [{ type: 'text', text: 'Enfant' }] },
          ] }] },
        ],
      }],
    }] })
    expect(richTextToPlain(result)).toBe('Premier\nSuite\nEnfant')
    expect(isRichTextEmpty(result)).toBe(false)
    expect(sanitizeRichText(result)).toEqual(result)
  })

  it('supprime les nœuds, marques et liens interdits sans perdre le texte autorisé', () => {
    const links = ['javascript:alert(1)', 'data:text/html,x', '//exemple.fr', 'https://', 'https://exemple.fr/\nX', 'mailto:']
    const input = {
      type: 'doc',
      content: [
        { type: 'image', attrs: { src: 'https://exemple.fr/a' } },
        { type: 'paragraph', content: [
          ...links.map((href) => ({ type: 'text', text: 'x', marks: [{ type: 'link', attrs: { href } }, { type: 'strike' }] })),
          { type: 'text', text: 'mail', marks: [{ type: 'link', attrs: { href: 'mailto:ami@exemple.fr' } }, { type: 'bold' }, { type: 'bold' }] },
          { type: 'image' }, { type: 'text', text: '' },
        ] },
      ],
    }
    expect(sanitizeRichText(input)).toEqual({ type: 'doc', content: [{
      type: 'paragraph', content: [
        ...links.map(() => ({ type: 'text', text: 'x' })),
        { type: 'text', text: 'mail', marks: [{ type: 'link', attrs: { href: 'mailto:ami@exemple.fr' } }, { type: 'bold' }] },
      ],
    }] })
  })

  it('résiste aux entrées inconnues, listes mal formées et références circulaires', () => {
    for (const input of [null, '', [], {}, { type: 'doc', content: null }, { type: 'doc', content: [{ type: 'heading' }] }]) {
      expect(sanitizeRichText(input)).toEqual(emptyRichText())
    }
    const cyclic: { type: string; content: unknown[] } = { type: 'bulletList', content: [] }
    cyclic.content.push({ type: 'listItem', content: [{ type: 'paragraph' }, cyclic] })
    expect(sanitizeRichText({ type: 'doc', content: [cyclic] })).toEqual({
      type: 'doc', content: [{ type: 'bulletList', content: [{ type: 'listItem', content: [{ type: 'paragraph' }] }] }],
    })
    expect(sanitizeRichText({ type: 'doc', content: [{ type: 'bulletList', content: [{ type: 'listItem', content: [] }] }] }))
      .toEqual(emptyRichText())
  })
})
