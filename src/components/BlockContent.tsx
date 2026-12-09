import { formatBirthDate, formatPeriod } from '../model/dates'
import { isRichTextEmpty } from '../model/richText'
import type { Block, Cv, CvLanguage, EducationItem, ExperienceItem, ReferenceItem, SimpleItem } from '../model/types'
import { templates } from '../model/templates'
import { RichTextView } from './RichTextView'

type Item = EducationItem | ExperienceItem | SimpleItem | ReferenceItem

function hasItemContent(item: Item): boolean {
  return !isRichTextEmpty(item.description) ||
    Object.entries(item).some(([key, value]) => key !== 'id' && typeof value === 'string' && value.trim() !== '')
}

function ItemContent({ item, language }: { item: Item; language: CvLanguage }) {
  let title = ''
  let details = ''
  let period = ''
  let level = ''
  if ('position' in item) {
    title = item.position
    details = [item.organization, item.location].filter((value) => value.trim()).join(' · ')
    period = formatPeriod(item.startDate, item.endDate, item.current, language)
  } else if ('degree' in item) {
    title = item.degree
    details = [item.institution, item.location].filter((value) => value.trim()).join(' · ')
    period = formatPeriod(item.startDate, item.endDate, false, language)
  } else if ('level' in item) {
    title = item.name
    level = item.level
  } else {
    title = item.name
    details = [item.role, item.contact].filter((value) => value.trim()).join(' · ')
  }
  return (
    <div className="cv-item">
      {(title.trim() || period || level.trim()) && <div className="cv-item-heading">
        {title.trim() && <b>{title}</b>}
        {period && <span className="cv-period">{period}</span>}
        {level.trim() && <span className="cv-level">{level}</span>}
      </div>}
      {details && <div className="cv-details">{details}</div>}
      {!isRichTextEmpty(item.description) && <RichTextView value={item.description} />}
    </div>
  )
}

export type BlockPart = { from: number; to: number; title: boolean }

export function BlockContent({ block, cv, part }: { block: Block; cv: Cv; part?: BlockPart }) {
  let content
  let empty = false
  if (block.type === 'identity') {
    const { name, label, email, phone, location, birthDate, drivingLicense, linkedin, website, custom } = cv.basics
    const other = [email, phone, location, { ...birthDate, value: formatBirthDate(birthDate.value, cv.language) },
      drivingLicense, linkedin, website, custom].filter((field) => field.visible && field.value.trim())
    const side = templates[cv.templateId].photo
    const photo = side !== 'none' && cv.basics.photo.visible ? cv.basics.photo.dataUrl : null
    empty = !photo && !(name.visible && name.value.trim()) && !(label.visible && label.value.trim()) && other.length === 0
    content = <div className={`cv-identity${photo ? ` with-photo photo-${side}` : ''}`}>
      {photo && <img className="cv-photo" src={photo} alt="" />}
      <div className="cv-identity-text">
        {name.visible && name.value.trim() && <b className="cv-name">{name.value}</b>}
        {label.visible && label.value.trim() && <div>{label.value}</div>}
        {other.length > 0 && <div className="cv-contacts">{other.map((field, index) => <span key={index}>{field.value}</span>)}</div>}
      </div>
    </div>
  } else if ('text' in block) {
    empty = isRichTextEmpty(block.text)
    content = !empty && <RichTextView value={block.text} />
  } else {
    const all = block.items.filter(hasItemContent)
    empty = all.length === 0
    // Un morceau de bloc n'affiche que sa plage d'éléments
    const items = part && part.to > part.from ? all.slice(part.from, part.to) : all
    content = items.map((item) => <ItemContent key={item.id} item={item} language={cv.language} />)
  }
  return <>
    {block.type !== 'identity' && (part?.title ?? true) && <strong className="cv-block-title">{block.title}</strong>}
    {empty ? <span className="block-empty" lang="fr">Vide : clique sur ✎ pour remplir</span> : content}
    {!block.visible && <span className="block-hidden" lang="fr">masqué</span>}
  </>
}
