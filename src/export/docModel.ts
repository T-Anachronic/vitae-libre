import { formatBirthDate, formatPeriod } from '../model/dates'
import { isRichTextEmpty } from '../model/richText'
import type { RichText } from '../model/richText'
import { templateZones, templates } from '../model/templates'
import type { Cv, EducationItem, ExperienceItem, ReferenceItem, SimpleItem, ZoneId } from '../model/types'

export type DocIdentityField = { text: string; kind: 'email' | 'website' | 'text' }
export type DocIdentityBlock = {
  kind: 'identity'
  name?: string
  label?: string
  photo?: string
  fields: DocIdentityField[]
}
export type DocItem = {
  title?: string
  subtitle?: string
  period?: string
  level?: string
  description: RichText
}
export type DocListBlock = { kind: 'items'; title: string; items: DocItem[] }
export type DocRichBlock = { kind: 'rich'; title: string; text: RichText }
export type DocBlock = DocIdentityBlock | DocListBlock | DocRichBlock
export type DocZone = { id: ZoneId; width: 'narrow' | 'wide' | 'full'; blocks: DocBlock[] }
export type DocModel = { title: string; author?: string; language: Cv['language']; zones: DocZone[] }

type Item = EducationItem | ExperienceItem | SimpleItem | ReferenceItem

function hasContent(item: Item): boolean {
  return !isRichTextEmpty(item.description) || Object.entries(item)
    .some(([key, value]) => key !== 'id' && typeof value === 'string' && value.trim() !== '')
}

function itemModel(item: Item, cv: Cv): DocItem {
  if ('position' in item) {
    return {
      title: item.position.trim() || undefined,
      subtitle: [item.organization, item.location].filter((value) => value.trim()).join(' · ') || undefined,
      period: formatPeriod(item.startDate, item.endDate, item.current, cv.language) || undefined,
      description: item.description,
    }
  }
  if ('degree' in item) {
    return {
      title: item.degree.trim() || undefined,
      subtitle: [item.institution, item.location].filter((value) => value.trim()).join(' · ') || undefined,
      period: formatPeriod(item.startDate, item.endDate, false, cv.language) || undefined,
      description: item.description,
    }
  }
  if ('level' in item) {
    return {
      title: item.name.trim() || undefined,
      level: item.level.trim() || undefined,
      description: item.description,
    }
  }
  return {
    title: item.name.trim() || undefined,
    subtitle: [item.role, item.contact].filter((value) => value.trim()).join(' · ') || undefined,
    description: item.description,
  }
}

export function cvToDocModel(cv: Cv): DocModel {
  const author = cv.basics.name.visible ? cv.basics.name.value.trim() || undefined : undefined
  const zones = templateZones(templates[cv.templateId]).map((zone): DocZone => ({
    id: zone.id,
    width: zone.width,
    blocks: cv.blocks.filter((block) => block.visible && block.zone === zone.id).map((block): DocBlock => {
      if (block.type === 'identity') {
        const { name, label, email, phone, location, birthDate, drivingLicense, linkedin, website, custom } = cv.basics
        const candidates: [typeof email, DocIdentityField['kind']][] = [
          [email, 'email'],
          [phone, 'text'],
          [location, 'text'],
          [{ ...birthDate, value: formatBirthDate(birthDate.value, cv.language) }, 'text'],
          [drivingLicense, 'text'],
          [linkedin, 'website'],
          [website, 'website'],
          [custom, 'text'],
        ]
        const fields = candidates.flatMap(([field, kind]) => field.visible && field.value.trim()
          ? [{ text: field.value.trim(), kind }]
          : [])
        return {
          kind: 'identity',
          name: name.visible ? name.value.trim() || undefined : undefined,
          label: label.visible ? label.value.trim() || undefined : undefined,
          photo: templates[cv.templateId].photo !== 'none' && cv.basics.photo.visible ? cv.basics.photo.dataUrl ?? undefined : undefined,
          fields,
        }
      }
      if ('text' in block) return { kind: 'rich', title: block.title, text: block.text }
      return {
        kind: 'items',
        title: block.title,
        items: block.items.filter(hasContent).map((item) => itemModel(item, cv)),
      }
    }),
  }))
  return { title: cv.name, author, language: cv.language, zones }
}
