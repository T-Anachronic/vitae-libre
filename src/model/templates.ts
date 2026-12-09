import type { BlockType, TemplateId, ZoneId } from './types'

export type Template = {
  id: TemplateId
  number: number
  name: string
  banner: boolean
  top: boolean
  columns: 'one' | 'side-left' | 'side-right' | 'two'
  bottom: boolean
  footer: boolean
  sideFullHeight: boolean
  // La zone du bas est coupée en deux colonnes (bas + bas à droite), réglées par la même ligne que les colonnes
  bottomSplit: boolean
  // Côté de la photo dans le bloc Identité ; « none » : le modèle n'affiche pas de photo
  photo: 'left' | 'right' | 'none'
  // Largeur par défaut de la colonne de gauche, si elle diffère de la règle générale
  split?: number
}

export type TemplateZone = { id: ZoneId; width: 'narrow' | 'wide' | 'full' }

const t = (
  number: number,
  name: string,
  options: Partial<Omit<Template, 'id' | 'number' | 'name'>> = {},
): Template => ({
  id: `m${number}` as TemplateId,
  number,
  name,
  banner: false,
  top: false,
  columns: 'one',
  bottom: false,
  footer: false,
  sideFullHeight: false,
  bottomSplit: false,
  photo: 'left',
  ...options,
})

export const templateList: Template[] = [
  t(1, 'Étroite à gauche', { columns: 'side-left' }),
  t(2, 'Étroite à gauche + pied', { columns: 'side-left', footer: true }),
  t(3, 'Étroite à droite', { columns: 'side-right' }),
  t(4, 'Étroite à droite + pied', { columns: 'side-right', footer: true }),
  t(5, 'Étroite gauche pleine hauteur + pied', { columns: 'side-left', footer: true, sideFullHeight: true }),
  t(6, 'Étroite droite pleine hauteur + pied', { columns: 'side-right', footer: true, sideFullHeight: true }),
  t(7, 'Étroite à gauche + bas', { columns: 'side-left', bottom: true }),
  t(8, 'Étroite à droite + bas', { columns: 'side-right', bottom: true }),
  t(9, 'Haut + étroite à gauche', { top: true, columns: 'side-left' }),
  t(10, 'Haut + étroite à droite', { top: true, columns: 'side-right' }),
  t(11, 'Deux colonnes + bas', { columns: 'two', bottom: true }),
  t(12, 'Deux colonnes + bas + pied', { columns: 'two', bottom: true, footer: true }),
  t(13, 'Une colonne + pied', { footer: true }),
  t(14, 'Bandeau + une colonne', { banner: true }),
  t(15, 'Bandeau + une colonne + pied', { banner: true, footer: true }),
  t(16, 'Bandeau + étroite à gauche', { banner: true, columns: 'side-left' }),
  t(17, 'Bandeau + étroite à gauche + pied', { banner: true, columns: 'side-left', footer: true }),
  t(18, 'Bandeau + étroite à droite', { banner: true, columns: 'side-right' }),
  t(19, 'Bandeau + étroite à droite + pied', { banner: true, columns: 'side-right', footer: true }),
  t(20, 'Bandeau + étroite à gauche + bas', { banner: true, columns: 'side-left', bottom: true }),
  t(21, 'Bandeau + étroite à droite + bas', { banner: true, columns: 'side-right', bottom: true }),
  t(22, 'Bandeau + haut + étroite à gauche', { banner: true, top: true, columns: 'side-left' }),
  t(23, 'Bandeau + haut + étroite à droite', { banner: true, top: true, columns: 'side-right' }),
  t(24, 'Étroite gauche pleine hauteur + bandeau', { banner: true, columns: 'side-left', sideFullHeight: true }),
  t(25, 'Étroite gauche pleine hauteur + bandeau + pied', { banner: true, columns: 'side-left', footer: true, sideFullHeight: true }),
  t(26, 'Étroite droite pleine hauteur + bandeau', { banner: true, columns: 'side-right', sideFullHeight: true }),
  t(27, 'Étroite droite pleine hauteur + bandeau + pied', { banner: true, columns: 'side-right', footer: true, sideFullHeight: true }),
  t(28, 'Photo à gauche + résumé + bas en 2 colonnes', { banner: true, top: true, bottom: true, bottomSplit: true }),
  t(29, 'Photo à droite + résumé + bas en 2 colonnes', { banner: true, top: true, bottom: true, bottomSplit: true, photo: 'right' }),
  t(30, 'Sans photo + résumé + bas étroit et large', { banner: true, top: true, bottom: true, bottomSplit: true, photo: 'none', split: 34 }),
  t(31, 'Photo à gauche + résumé + bas en 2 colonnes + pied', { banner: true, top: true, bottom: true, bottomSplit: true, footer: true }),
]

export const templates = Object.fromEntries(templateList.map((template) => [template.id, template])) as Record<TemplateId, Template>

function columnZones(template: Template): TemplateZone[] {
  if (template.columns === 'side-left') return [
    { id: 'side', width: 'narrow' },
    { id: 'main', width: 'wide' },
  ]
  if (template.columns === 'side-right') return [
    { id: 'main', width: 'wide' },
    { id: 'side', width: 'narrow' },
  ]
  if (template.columns === 'two') return [
    { id: 'col1', width: 'wide' },
    { id: 'col2', width: 'wide' },
  ]
  return [{ id: 'main', width: 'full' }]
}

export function templateZones(template: Template): TemplateZone[] {
  return [
    ...(template.banner ? [{ id: 'header' as const, width: 'full' as const }] : []),
    ...(template.top ? [{ id: 'top' as const, width: 'full' as const }] : []),
    ...columnZones(template),
    ...(template.bottom && template.bottomSplit ? [{ id: 'bottom' as const, width: 'wide' as const }, { id: 'bottom2' as const, width: 'wide' as const }]
      : template.bottom ? [{ id: 'bottom' as const, width: 'full' as const }] : []),
    ...(template.footer ? [{ id: 'footer' as const, width: 'full' as const }] : []),
  ]
}

export function defaultZoneFor(template: Template, type: BlockType): ZoneId {
  const zones = new Set(templateZones(template).map((zone) => zone.id))
  if (type === 'identity') {
    if (zones.has('header')) return 'header'
    if (zones.has('side')) return 'side'
    if (zones.has('top')) return 'top'
  }
  // Modèles avec bas en 2 colonnes : résumé en haut, listes courtes en bas (compétences à gauche, langues et loisirs à droite).
  // Les blocs longs (expériences, formations, etc.) restent dans la zone principale, qui continue en page 2 :
  // le bas ne tient que sur la page 1 et ne doit jamais déborder.
  if (template.bottomSplit) {
    if (type === 'summary' && zones.has('top')) return 'top'
    if (type === 'skills' || type === 'computerSkills') return 'bottom'
    if (type === 'softSkills' || type === 'languages' || type === 'interests') return 'bottom2'
  }
  if (type === 'skills' || type === 'computerSkills' || type === 'softSkills' ||
    type === 'languages' || type === 'interests') {
    if (zones.has('side')) return 'side'
    if (zones.has('col2')) return 'col2'
  }
  if (zones.has('main')) return 'main'
  return 'col1'
}

export function isFirstPageOnly(zone: ZoneId): boolean {
  return zone === 'header' || zone === 'top' || zone === 'bottom' || zone === 'bottom2' || zone === 'footer'
}

export function migrationTemplateId(value: unknown): TemplateId {
  const legacy: Record<string, TemplateId> = {
    'lateral-gauche': 'm1',
    'lateral-droite': 'm3',
    'une-colonne': 'm14',
    'bandeau-deux-colonnes': 'm16',
  }
  if (typeof value === 'string' && Object.hasOwn(templates, value)) return value as TemplateId
  if (typeof value === 'string' && Object.hasOwn(legacy, value)) return legacy[value]
  return 'm1'
}
