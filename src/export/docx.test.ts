// @vitest-environment node

import { describe, expect, it } from 'vitest'
import { createExampleCv } from '../model/example'
import { buildDocx } from './docx'
import { setTemplate } from '../model/cv'

describe('export Word', () => {
  it('produit un fichier zip non vide', async () => {
    const blob = await buildDocx(createExampleCv('fr'))
    expect(blob.size).toBeGreaterThan(0)
    const bytes = new Uint8Array(await blob.arrayBuffer())
    expect(Array.from(bytes.slice(0, 2))).toEqual([0x50, 0x4b])
  })

  it.each(['m15', 'm25'] as const)('produit le modèle %s', async (templateId) => {
    const blob = await buildDocx(setTemplate(createExampleCv('fr'), templateId))
    expect(blob.size).toBeGreaterThan(0)
    expect(Array.from(new Uint8Array(await blob.arrayBuffer()).slice(0, 2))).toEqual([0x50, 0x4b])
  })
})
