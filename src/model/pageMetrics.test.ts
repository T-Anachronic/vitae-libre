import { describe, expect, it } from 'vitest'
import { defaultLayout } from './cv'
import { bandBoxes, pageCapacity, pageGrid, zoneWidthPercents, bandMinimums, fitLayout } from './pageMetrics'
import { templates } from './templates'

describe('grille A4', () => {
  it('étend une bande sur toute la largeur et place les colonnes ensuite', () => {
    const grid = pageGrid(templates.m16, defaultLayout('m16'), 0)
    expect(grid.gridTemplateColumns).toBe('34% 66%')
    expect(grid.gridTemplateAreas).toBe('"header header" "side main"')
  })

  it('garde seulement les colonnes sur les pages suivantes', () => {
    const grid = pageGrid(templates.m17, defaultLayout('m17'), 1)
    expect(grid.gridTemplateAreas).toBe('"side main"')
    expect(grid.gridTemplateRows).toBe('100%')
  })

  it('fait occuper toute la hauteur à la colonne étroite pleine hauteur', () => {
    const grid = pageGrid(templates.m25, defaultLayout('m25'), 0)
    expect(grid.gridTemplateAreas).toBe('"side header" "side main" "side footer"')
    expect(pageCapacity('m25', defaultLayout('m25')).first.side).toBeGreaterThan(
      pageCapacity('m25', defaultLayout('m25')).first.main ?? 0)
  })

  it('prépare deux colonnes égales', () => {
    const grid = pageGrid(templates.m11, defaultLayout('m11'), 0)
    expect(grid.gridTemplateColumns).toBe('50% 50%')
    expect(grid.gridTemplateAreas).toBe('"col1 col2" "bottom bottom"')
  })
})

describe('Position des bandes', () => {
  const layout = { columnSplit: 34, headerHeight: 18, topHeight: 14, bottomHeight: 22, footerHeight: 12 }

  it('place la zone haute tout en haut quand il n’y a pas de bandeau', () => {
    expect(bandBoxes(templates.m9, layout).top).toEqual({ top: 0, bottom: 14, left: 0, right: 100 })
  })

  it('place la zone basse tout en bas quand il n’y a pas de pied', () => {
    expect(bandBoxes(templates.m7, layout).bottom).toEqual({ top: 78, bottom: 100, left: 0, right: 100 })
  })

  it('empile bas et pied, bandeau et haut', () => {
    expect(bandBoxes(templates.m12, layout).bottom).toEqual({ top: 66, bottom: 88, left: 0, right: 100 })
    expect(bandBoxes(templates.m22, layout).top).toEqual({ top: 18, bottom: 32, left: 0, right: 100 })
  })

  it('limite les bandes à la grande colonne quand la colonne étroite est pleine hauteur', () => {
    expect(bandBoxes(templates.m25, layout).footer).toEqual({ top: 88, bottom: 100, left: 34, right: 100 })
    expect(bandBoxes(templates.m27, { ...layout, columnSplit: 66 }).header).toEqual({ top: 0, bottom: 18, left: 0, right: 66 })
    expect(zoneWidthPercents('m25', layout).header).toBe(66)
  })
})

describe('bandes jamais plus petites que leur contenu', () => {
  it('agrandit une bande trop petite pour son contenu', () => {
    const minimums = bandMinimums('m22', { header: 200 })
    expect(minimums.header).toBe(Math.ceil((200 + 2 + 24) / 1123 * 1000) / 10)
    expect(minimums.top).toBe(0)
    const layout = fitLayout('m22', { columnSplit: 34, headerHeight: 3, topHeight: 3, bottomHeight: 22, footerHeight: 12 }, minimums)
    expect(layout.headerHeight).toBe(minimums.header)
    expect(layout.topHeight).toBe(3)
  })

  it('ne dépasse jamais la page, même quand les bandes sont très remplies', () => {
    const layout = fitLayout('m22', { columnSplit: 34, headerHeight: 60, topHeight: 50, bottomHeight: 22, footerHeight: 12 }, { header: 60, top: 50 })
    expect(layout.headerHeight + layout.topHeight).toBeLessThanOrEqual(100)
  })
})

describe('bas en 2 colonnes', () => {
  it('place le bas et le bas à droite côte à côte, réglés par la ligne des colonnes', () => {
    const layout = defaultLayout('m30')
    expect(layout.columnSplit).toBe(34)
    const grid = pageGrid(templates.m30, layout, 0)
    expect(grid.gridTemplateColumns).toBe('34% 66%')
    expect(grid.gridTemplateAreas).toBe('"header header" "top top" "main main" "bottom bottom2"')
    expect(zoneWidthPercents('m30', layout)).toMatchObject({ main: 100, bottom: 34, bottom2: 66 })
    const capacity = pageCapacity('m30', layout)
    expect(capacity.first.bottom2).toBe(capacity.first.bottom)
    expect(bandMinimums('m30', { bottom: 50, bottom2: 200 }).bottom).toBe(bandMinimums('m30', { bottom: 200 }).bottom)
  })
})
