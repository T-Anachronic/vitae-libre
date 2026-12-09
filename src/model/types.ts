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

export type ZoneId = 'header' | 'top' | 'side' | 'main' | 'col1' | 'col2' | 'bottom' | 'bottom2' | 'footer'
export type TemplateId = 'm1' | 'm2' | 'm3' | 'm4' | 'm5' | 'm6' | 'm7' | 'm8' | 'm9' |
  'm10' | 'm11' | 'm12' | 'm13' | 'm14' | 'm15' | 'm16' | 'm17' | 'm18' | 'm19' |
  'm20' | 'm21' | 'm22' | 'm23' | 'm24' | 'm25' | 'm26' | 'm27' | 'm28' | 'm29' | 'm30' | 'm31'
export type CvStatus = 'en-cours' | 'termine' | 'exporte' | 'archive'
export type CvLanguage = 'fr' | 'en'
export type LayoutBand = 'headerHeight' | 'topHeight' | 'bottomHeight' | 'footerHeight'
export type CvLayout = {
  columnSplit: number
  headerHeight: number
  topHeight: number
  bottomHeight: number
  footerHeight: number
}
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
