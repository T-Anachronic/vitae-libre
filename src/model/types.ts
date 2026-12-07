export type VisibleField = { value: string; visible: boolean }

export type Basics = {
  name: VisibleField
  label: VisibleField
  email: VisibleField
  phone: VisibleField
  location: VisibleField
  birthDate: VisibleField
  drivingLicense: VisibleField
  linkedin: VisibleField
  website: VisibleField
  custom: VisibleField
  photo: { dataUrl: string | null; visible: boolean }
}

export type ZoneId = 'header' | 'side' | 'main' | 'col1' | 'col2'
export type TemplateId = 'lateral-gauche' | 'lateral-droite' | 'une-colonne' | 'bandeau-deux-colonnes'
export type CvStatus = 'en-cours' | 'termine' | 'exporte' | 'archive'
export type CvLanguage = 'fr' | 'en'
export type CvLayout = { columnSplit: number; headerHeight: number }
export type BlockType =
  | 'identity' | 'summary' | 'experience' | 'volunteer' | 'education'
  | 'certificates' | 'skills' | 'computerSkills' | 'softSkills' | 'languages'
  | 'awards' | 'references' | 'interests' | 'free'

export type ExperienceItem = {
  id: string
  position: string
  organization: string
  location: string
  startDate: string
  endDate: string
  current: boolean
  description: RichText
}

export type EducationItem = {
  id: string
  degree: string
  institution: string
  location: string
  startDate: string
  endDate: string
  description: RichText
}

export type SimpleItem = { id: string; name: string; level: string; description: RichText }
export type ReferenceItem = { id: string; name: string; role: string; contact: string; description: RichText }

type BlockBase<T extends BlockType> = {
  id: string
  type: T
  title: string
  zone: ZoneId
  visible: boolean
}

export type Block =
  | BlockBase<'identity'>
  | (BlockBase<'summary' | 'free'> & { text: RichText })
  | (BlockBase<'experience' | 'volunteer'> & { items: ExperienceItem[] })
  | (BlockBase<'education' | 'certificates'> & { items: EducationItem[] })
  | (BlockBase<'skills' | 'computerSkills' | 'softSkills' | 'languages' | 'awards' | 'interests'> & { items: SimpleItem[] })
  | (BlockBase<'references'> & { items: ReferenceItem[] })

export type Cv = {
  schemaVersion: 1
  id: string
  name: string
  status: CvStatus
  templateId: TemplateId
  language: CvLanguage
  layout: CvLayout
  createdAt: string
  updatedAt: string
  basics: Basics
  blocks: Block[]
}
import type { RichText } from './richText'

export type { RichText } from './richText'
