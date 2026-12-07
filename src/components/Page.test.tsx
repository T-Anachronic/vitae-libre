import { DndContext } from '@dnd-kit/core'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { LibraryItem } from './Page'

describe('Bibliothèque de blocs', () => {
  it('désactive la carte Identité déjà présente et garde les autres cartes disponibles', () => {
    const render = (disabled: boolean) => renderToStaticMarkup(
      <DndContext><LibraryItem type="identity" disabled={disabled} dispatch={() => {}} /></DndContext>,
    )
    expect(render(true)).toContain('disabled=""')
    expect(render(true)).toContain('Déjà sur la page')
    expect(render(false)).not.toContain('disabled=""')
    expect(render(false)).not.toContain('Déjà sur la page')
  })
})
