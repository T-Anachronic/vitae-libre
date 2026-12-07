import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createBlock, createEmptyCv } from '../model/cv'
import { richTextFromPlain } from '../model/richText'
import { BlockForm } from './BlockForm'

describe('Formulaire des blocs', () => {
  it('propose les niveaux anglais et laisse un champ de texte libre', () => {
    const cv = createEmptyCv('CV', 'lateral-gauche', 'en')
    const block = createBlock('languages', 'side', 'en')
    if (block.type !== 'languages') throw new Error('Type de bloc incorrect')
    block.items.push({ id: 'item', name: 'English', level: 'Personal level', description: richTextFromPlain('') })
    const html = renderToStaticMarkup(<BlockForm block={block} basics={cv.basics} language="en" openItemId="item" focusItemId={null}
      onOpenItem={() => {}} onBlockChange={() => {}} onBasicsChange={() => {}} onItemAction={() => undefined} onReorder={() => {}} />)
    expect(html).toContain('<datalist')
    expect(html).toContain('value="Fluent (C1)"')
    expect(html).toContain('value="Personal level"')
    expect(html).toContain('lang="en" spellCheck="true"')
    expect(html).not.toContain('Courant (C1)')
  })
})
