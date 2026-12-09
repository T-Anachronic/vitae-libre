import type { RichText, RichTextInline, RichTextList, RichTextMark, RichTextParagraph } from '../model/richText'
import type { Cv } from '../model/types'
import { isFirstPageOnly, templateZones, templates } from '../model/templates'
import { cvToDocModel } from './docModel'
import type { DocBlock, DocItem, DocModel, DocZone } from './docModel'

const PAGE_WIDTH = 11906
const PAGE_HEIGHT = 16838
const MARGIN = 454
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2
const CELL_PADDING = 283
const FONT_SIZE = 10
const FONT_COLOR = '1F2328'
const BLUE = '2F5D8A'
const GREY = '57606A'

type DocxModule = typeof import('docx')
type Paragraph = InstanceType<DocxModule['Paragraph']>
type FileChild = InstanceType<DocxModule['Paragraph']> | InstanceType<DocxModule['Table']>

function runOptions(marks: RichTextMark[] | undefined, language: string) {
  const link = marks?.find((mark) => mark.type === 'link')
  return {
    bold: marks?.some((mark) => mark.type === 'bold'),
    italics: marks?.some((mark) => mark.type === 'italic'),
    underline: marks?.some((mark) => mark.type === 'underline') || link ? {} : undefined,
    color: link ? BLUE : undefined,
    font: 'Arial',
    size: FONT_SIZE * 2,
    language: { value: language },
  }
}

function inlineChildren(inlines: RichTextInline[] | undefined, language: string, docx: DocxModule) {
  const children: (
    InstanceType<DocxModule['TextRun']> |
    InstanceType<DocxModule['ExternalHyperlink']>
  )[] = []
  for (const inline of inlines ?? []) {
    if (inline.type === 'hardBreak') {
      children.push(new docx.TextRun({ break: 1 }))
      continue
    }
    const options = runOptions(inline.marks, language)
    const run = new docx.TextRun({ ...options, text: inline.text })
    const link = inline.marks?.find((mark) => mark.type === 'link')
    if (link?.type === 'link') children.push(new docx.ExternalHyperlink({ link: link.attrs.href, children: [run] }))
    else children.push(run)
  }
  return children
}

function richParagraph(
  node: RichTextParagraph,
  language: string,
  docx: DocxModule,
  list?: { kind: 'bullet' | 'number'; level: number },
): Paragraph {
  return new docx.Paragraph({
    children: inlineChildren(node.content, language, docx),
    bullet: list?.kind === 'bullet' ? { level: list.level } : undefined,
    numbering: list?.kind === 'number' ? { reference: 'vitae-numbered', level: list.level } : undefined,
    spacing: { before: 0, after: 80, line: 240 },
  })
}

function richList(node: RichTextList, language: string, docx: DocxModule, level = 0): Paragraph[] {
  return node.content.flatMap((item) => {
    const [first, ...rest] = item.content
    const firstParagraph = richParagraph(first, language, docx, {
      kind: node.type === 'bulletList' ? 'bullet' : 'number',
      level: Math.min(level, 8),
    })
    return [
      firstParagraph,
      ...rest.flatMap((child) => child.type === 'paragraph'
        ? [richParagraph(child, language, docx)]
        : richList(child, language, docx, Math.min(level + 1, 8))),
    ]
  })
}

function richText(text: RichText, language: string, docx: DocxModule): Paragraph[] {
  return text.content.flatMap((node) => node.type === 'paragraph'
    ? [richParagraph(node, language, docx)]
    : richList(node, language, docx))
}

function blockTitle(title: string, language: string, docx: DocxModule): Paragraph {
  return new docx.Paragraph({
    children: [new docx.TextRun({
      text: title.toLocaleUpperCase(language === 'fr-FR' ? 'fr-FR' : 'en-GB'),
      bold: true,
      size: 21,
      color: BLUE,
      font: 'Arial',
      language: { value: language },
    })],
    spacing: { before: 200, after: 100 },
    border: { bottom: { color: BLUE, style: docx.BorderStyle.SINGLE, size: 4, space: 2 } },
    keepNext: true,
  })
}

function identityBlock(block: Extract<DocBlock, { kind: 'identity' }>, language: string, docx: DocxModule): Paragraph[] {
  const paragraphs: Paragraph[] = []
  const photo = block.photo?.match(/^data:image\/(jpeg|png);base64,(.+)$/)
  if (photo) {
    const binary = atob(photo[2])
    const data = Uint8Array.from(binary, (char) => char.charCodeAt(0))
    paragraphs.push(new docx.Paragraph({
      children: [new docx.ImageRun({ type: photo[1] === 'png' ? 'png' : 'jpg', data, transformation: { width: 90, height: 90 } })],
      spacing: { after: 80 },
    }))
  }
  if (block.name) paragraphs.push(new docx.Paragraph({
    children: [new docx.TextRun({ text: block.name, bold: true, size: 36, font: 'Arial', color: FONT_COLOR, language: { value: language } })],
    spacing: { after: 40 },
  }))
  if (block.label) paragraphs.push(new docx.Paragraph({
    children: [new docx.TextRun({ text: block.label, size: 22, font: 'Arial', color: FONT_COLOR, language: { value: language } })],
    spacing: { after: 100 },
  }))
  for (const field of block.fields) {
    const options = { text: field.text, font: 'Arial', size: 20, color: field.kind === 'text' ? FONT_COLOR : BLUE, language: { value: language } }
    const run = new docx.TextRun(options)
    const href = field.kind === 'email' ? `mailto:${field.text}` : /^[a-z]+:/i.test(field.text) ? field.text : `https://${field.text}`
    paragraphs.push(new docx.Paragraph({
      children: field.kind === 'text' ? [run] : [new docx.ExternalHyperlink({ link: href, children: [run] })],
      spacing: { after: 50 },
    }))
  }
  return paragraphs
}

function itemParagraphs(item: DocItem, narrow: boolean, language: string, docx: DocxModule): Paragraph[] {
  const result: Paragraph[] = []
  if (item.title || item.period || item.level) {
    const first: InstanceType<DocxModule['TextRun']>[] = []
    if (item.title) first.push(new docx.TextRun({ text: item.title, bold: true, font: 'Arial', size: 20, color: FONT_COLOR, language: { value: language } }))
    const right = item.period ?? item.level
    if (right && !narrow && (item.period || item.level)) {
      first.push(new docx.TextRun({ children: [new docx.Tab()] }))
      first.push(new docx.TextRun({ text: right, color: GREY, font: 'Arial', size: 20, language: { value: language } }))
    }
    result.push(new docx.Paragraph({
      children: first,
      tabStops: [{ type: docx.TabStopType.RIGHT, position: docx.TabStopPosition.MAX }],
      spacing: { before: 100, after: 30 },
      keepNext: true,
    }))
    if (narrow && item.period) result.push(new docx.Paragraph({
      children: [new docx.TextRun({ text: item.period, color: GREY, font: 'Arial', size: 20, language: { value: language } })],
      spacing: { after: 30 },
      keepNext: true,
    }))
  }
  if (item.subtitle) result.push(new docx.Paragraph({
    children: [new docx.TextRun({ text: item.subtitle, color: GREY, font: 'Arial', size: 20, language: { value: language } })],
    spacing: { after: 40 },
    keepNext: true,
  }))
  if (narrow && item.level) result.push(new docx.Paragraph({
    children: [new docx.TextRun({ text: item.level, color: GREY, font: 'Arial', size: 20, language: { value: language } })],
    alignment: docx.AlignmentType.RIGHT,
    spacing: { after: 40 },
  }))
  result.push(...richText(item.description, language, docx))
  return result
}

function blockParagraphs(block: DocBlock, narrow: boolean, language: string, docx: DocxModule): Paragraph[] {
  if (block.kind === 'identity') return identityBlock(block, language, docx)
  if (block.kind === 'rich') return [blockTitle(block.title, language, docx), ...richText(block.text, language, docx)]
  return [blockTitle(block.title, language, docx), ...block.items.flatMap((item) => itemParagraphs(item, narrow, language, docx))]
}

function zoneParagraphs(zone: DocZone, language: string, docx: DocxModule): Paragraph[] {
  const paragraphs = zone.blocks.flatMap((block) => blockParagraphs(block, zone.width === 'narrow', language, docx))
  return paragraphs.length ? paragraphs : [new docx.Paragraph('')]
}

const noBorders = (docx: DocxModule) => ({
  top: { style: docx.BorderStyle.NONE },
  bottom: { style: docx.BorderStyle.NONE },
  left: { style: docx.BorderStyle.NONE },
  right: { style: docx.BorderStyle.NONE },
  insideHorizontal: { style: docx.BorderStyle.NONE },
  insideVertical: { style: docx.BorderStyle.NONE },
})

function structureTable(model: DocModel, cv: Cv, language: string, docx: DocxModule): InstanceType<DocxModule['Table']> {
  const template = templates[cv.templateId]
  const modelZones = new Map(model.zones.map((zone) => [zone.id, zone]))
  const columnZones = templateZones(template).filter((zone) => !isFirstPageOnly(zone.id))
  // Bas coupé en deux : le tableau a deux colonnes, la zone principale les occupe toutes les deux
  const split = template.columns === 'one' && template.bottomSplit
  const count = split ? 2 : columnZones.length
  const widths = template.columns === 'one' && !split
    ? [CONTENT_WIDTH]
    : template.columns === 'two'
      ? [Math.floor(CONTENT_WIDTH / 2), CONTENT_WIDTH - Math.floor(CONTENT_WIDTH / 2)]
      : [Math.round(CONTENT_WIDTH * cv.layout.columnSplit / 100), CONTENT_WIDTH - Math.round(CONTENT_WIDTH * cv.layout.columnSplit / 100)]
  const cell = (zone: DocZone, index: number, children = zoneParagraphs(zone, language, docx)) => new docx.TableCell({
    children,
    width: { size: widths[index], type: docx.WidthType.DXA },
    shading: zone.id === 'side' ? { fill: 'EAF0F6' } : undefined,
    margins: { top: CELL_PADDING, bottom: CELL_PADDING, left: CELL_PADDING, right: CELL_PADDING },
  })
  if (template.sideFullHeight && count === 2) {
    const side = modelZones.get('side')!
    const wideChildren = templateZones(template)
      .filter((zone) => zone.id !== 'side')
      .flatMap((zone) => zoneParagraphs(modelZones.get(zone.id)!, language, docx))
    const children = template.columns === 'side-left' ? [
      cell(side, 0),
      cell(modelZones.get('main')!, 1, wideChildren),
    ] : [
      cell(modelZones.get('main')!, 0, wideChildren),
      cell(side, 1),
    ]
    return new docx.Table({
      rows: [new docx.TableRow({ children, cantSplit: false })],
      width: { size: CONTENT_WIDTH, type: docx.WidthType.DXA },
      columnWidths: widths,
      layout: docx.TableLayoutType.FIXED,
      borders: noBorders(docx),
    })
  }
  const rows = templateZones(template).flatMap((zone) => {
    if (!isFirstPageOnly(zone.id) || zone.id === 'bottom2') return []
    if (zone.id === 'bottom' && template.bottomSplit) {
      return [new docx.TableRow({ children: [cell(modelZones.get('bottom')!, 0), cell(modelZones.get('bottom2')!, 1)], cantSplit: false })]
    }
    const full = new docx.TableCell({
      children: zoneParagraphs(modelZones.get(zone.id)!, language, docx),
      width: { size: CONTENT_WIDTH, type: docx.WidthType.DXA },
      columnSpan: count,
      margins: { top: CELL_PADDING, bottom: CELL_PADDING, left: CELL_PADDING, right: CELL_PADDING },
    })
    return [new docx.TableRow({ children: [full], cantSplit: false })]
  })
  const before = rows.splice(0, template.banner || template.top ? (template.banner ? 1 : 0) + (template.top ? 1 : 0) : 0)
  const columnRow = new docx.TableRow({
    children: split
      ? [new docx.TableCell({
        children: zoneParagraphs(modelZones.get('main')!, language, docx),
        width: { size: CONTENT_WIDTH, type: docx.WidthType.DXA },
        columnSpan: 2,
        margins: { top: CELL_PADDING, bottom: CELL_PADDING, left: CELL_PADDING, right: CELL_PADDING },
      })]
      : columnZones.map((zone, index) => cell(modelZones.get(zone.id)!, index)),
    cantSplit: false,
  })
  return new docx.Table({
    rows: [...before, columnRow, ...rows],
    width: { size: CONTENT_WIDTH, type: docx.WidthType.DXA },
    columnWidths: widths,
    layout: docx.TableLayoutType.FIXED,
    borders: noBorders(docx),
  })
}

function documentChildren(model: DocModel, cv: Cv, language: string, docx: DocxModule): FileChild[] {
  return [structureTable(model, cv, language, docx)]
}

export async function buildDocx(cv: Cv): Promise<Blob> {
  const docx = await import('docx')
  const model = cvToDocModel(cv)
  const language = cv.language === 'fr' ? 'fr-FR' : 'en-GB'
  const document = new docx.Document({
    title: model.title,
    creator: model.author ?? '',
    styles: {
      default: {
        document: {
          run: { font: 'Arial', size: FONT_SIZE * 2, color: FONT_COLOR, language: { value: language } },
          paragraph: { spacing: { after: 80, line: 240 } },
        },
      },
    },
    numbering: {
      config: [{
        reference: 'vitae-numbered',
        levels: Array.from({ length: 9 }, (_, level) => ({
          level,
          format: docx.LevelFormat.DECIMAL,
          text: '%1.',
          alignment: docx.AlignmentType.LEFT,
          style: { paragraph: { indent: { left: 360 + level * 360, hanging: 180 } } },
        })),
      }],
    },
    sections: [{
      properties: {
        page: {
          size: { width: PAGE_WIDTH, height: PAGE_HEIGHT },
          margin: { top: MARGIN, bottom: MARGIN, left: MARGIN, right: MARGIN },
        },
      },
      children: documentChildren(model, cv, language, docx),
    }],
  })
  return docx.Packer.toBlob(document)
}
