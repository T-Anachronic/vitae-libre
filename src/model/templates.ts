import type { BlockType, TemplateId, ZoneId } from './types'

export type Template = {
  id: TemplateId
  name: string
  zones: { id: ZoneId; label: string; width: 'narrow' | 'wide' | 'full' }[]
  fallbackZone: ZoneId
  defaultZones: Record<BlockType, ZoneId>
}

const lateralZones: Record<BlockType, ZoneId> = {
  identity: 'side',
  summary: 'main',
  experience: 'main',
  volunteer: 'main',
  education: 'main',
  certificates: 'main',
  skills: 'side',
  computerSkills: 'side',
  softSkills: 'side',
  languages: 'side',
  awards: 'main',
  references: 'main',
  interests: 'side',
  free: 'main',
}

const singleZones: Record<BlockType, ZoneId> = {
  identity: 'header',
  summary: 'main',
  experience: 'main',
  volunteer: 'main',
  education: 'main',
  certificates: 'main',
  skills: 'main',
  computerSkills: 'main',
  softSkills: 'main',
  languages: 'main',
  awards: 'main',
  references: 'main',
  interests: 'main',
  free: 'main',
}

const bannerZones: Record<BlockType, ZoneId> = {
  identity: 'header',
  summary: 'col1',
  experience: 'col1',
  volunteer: 'col1',
  education: 'col1',
  certificates: 'col1',
  skills: 'col2',
  computerSkills: 'col2',
  softSkills: 'col2',
  languages: 'col2',
  awards: 'col1',
  references: 'col1',
  interests: 'col2',
  free: 'col1',
}

export const templates: Record<TemplateId, Template> = {
  'lateral-gauche': {
    id: 'lateral-gauche',
    name: 'Latérale gauche',
    zones: [
      { id: 'side', label: 'Colonne latérale', width: 'narrow' },
      { id: 'main', label: 'Zone principale', width: 'wide' },
    ],
    fallbackZone: 'main',
    defaultZones: { ...lateralZones },
  },
  'lateral-droite': {
    id: 'lateral-droite',
    name: 'Latérale droite',
    zones: [
      { id: 'main', label: 'Zone principale', width: 'wide' },
      { id: 'side', label: 'Colonne latérale', width: 'narrow' },
    ],
    fallbackZone: 'main',
    defaultZones: { ...lateralZones },
  },
  'une-colonne': {
    id: 'une-colonne',
    name: 'Une colonne',
    zones: [
      { id: 'header', label: 'En-tête', width: 'full' },
      { id: 'main', label: 'Zone principale', width: 'full' },
    ],
    fallbackZone: 'main',
    defaultZones: singleZones,
  },
  'bandeau-deux-colonnes': {
    id: 'bandeau-deux-colonnes',
    name: 'Bandeau + deux colonnes',
    zones: [
      { id: 'header', label: 'Bandeau', width: 'full' },
      { id: 'col1', label: 'Colonne 1', width: 'wide' },
      { id: 'col2', label: 'Colonne 2', width: 'wide' },
    ],
    fallbackZone: 'col1',
    defaultZones: bannerZones,
  },
}
