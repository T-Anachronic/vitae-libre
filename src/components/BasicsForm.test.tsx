import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createEmptyCv } from '../model/cv'
import { BasicsForm } from './BasicsForm'

describe('Informations personnelles', () => {
  it('propose de masquer la naissance et la photo pour un CV anglais tant que l’un des deux est visible', () => {
    const cv = createEmptyCv('CV', 'lateral-gauche', 'en')
    const render = () => renderToStaticMarkup(<BasicsForm basics={cv.basics} language={cv.language} onChange={() => {}} />)
    expect(render()).toContain('Masquer ces champs sur ce CV')
    expect(render()).toContain('lang="en" spellCheck="true"')
    cv.basics.birthDate.visible = false
    expect(render()).toContain('Masquer ces champs sur ce CV')
    cv.basics.photo.visible = false
    expect(render()).not.toContain('Masquer ces champs sur ce CV')
    cv.language = 'fr'
    cv.basics.birthDate.visible = true
    expect(render()).not.toContain('Masquer ces champs sur ce CV')
  })
})
