export type RichTextMark =
  | { type: 'bold' | 'italic' | 'underline' }
  | { type: 'link'; attrs: { href: string } }

export type RichTextInline =
  | { type: 'text'; text: string; marks?: RichTextMark[] }
  | { type: 'hardBreak' }

export type RichTextParagraph = { type: 'paragraph'; content?: RichTextInline[] }
export type RichTextListItem = { type: 'listItem'; content: [RichTextParagraph, ...(RichTextParagraph | RichTextList)[]] }
export type RichTextList =
  | { type: 'bulletList'; content: RichTextListItem[] }
  | { type: 'orderedList'; attrs?: { start: number }; content: RichTextListItem[] }
export type RichText = { type: 'doc'; content: (RichTextParagraph | RichTextList)[] }

export function emptyRichText(): RichText {
  return { type: 'doc', content: [{ type: 'paragraph' }] }
}

export function richTextFromPlain(text: string): RichText {
  return {
    type: 'doc',
    content: text.split(/\r\n|\r|\n/).map((line) => line
      ? { type: 'paragraph', content: [{ type: 'text', text: line }] }
      : { type: 'paragraph' }),
  }
}

export function richTextToPlain(doc: RichText): string {
  function blocks(nodes: (RichTextParagraph | RichTextList)[]): string[] {
    return nodes.flatMap((node) => node.type === 'paragraph'
      ? [(node.content ?? []).map((inline) => inline.type === 'text' ? inline.text : '\n').join('')]
      : node.content.flatMap((item) => blocks(item.content)))
  }
  return blocks(doc.content).join('\n')
}

export function isRichTextEmpty(doc: RichText): boolean {
  return richTextToPlain(doc).trim().length === 0
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function safeHref(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const href = value.trim()
  if (!/^(https?:\/\/|mailto:)/i.test(href) || /\s/.test(href) ||
    [...href].some((char) => char.charCodeAt(0) < 32 || char.charCodeAt(0) === 127)) return null
  try {
    const url = new URL(href)
    if ((url.protocol === 'http:' || url.protocol === 'https:') && url.hostname) return href
    if (url.protocol === 'mailto:' && url.pathname) return href
  } catch {
    return null
  }
  return null
}

function sanitizeMarks(value: unknown): RichTextMark[] {
  if (!Array.isArray(value)) return []
  const result: RichTextMark[] = []
  const seen = new Set<string>()
  for (const mark of value) {
    if (!isRecord(mark) || typeof mark.type !== 'string' || seen.has(mark.type)) continue
    if (mark.type === 'bold' || mark.type === 'italic' || mark.type === 'underline') {
      result.push({ type: mark.type })
      seen.add(mark.type)
    } else if (mark.type === 'link' && isRecord(mark.attrs)) {
      const href = safeHref(mark.attrs.href)
      if (href) {
        result.push({ type: 'link', attrs: { href } })
        seen.add(mark.type)
      }
    }
  }
  return result
}

export function sanitizeRichText(value: unknown): RichText {
  const ancestors = new WeakSet<object>()

  function paragraph(node: unknown): RichTextParagraph | null {
    if (!isRecord(node) || node.type !== 'paragraph') return null
    const content: RichTextInline[] = []
    if (Array.isArray(node.content)) {
      for (const inline of node.content) {
        if (!isRecord(inline)) continue
        if (inline.type === 'hardBreak') content.push({ type: 'hardBreak' })
        if (inline.type === 'text' && typeof inline.text === 'string' && inline.text) {
          const marks = sanitizeMarks(inline.marks)
          content.push(marks.length ? { type: 'text', text: inline.text, marks } : { type: 'text', text: inline.text })
        }
      }
    }
    return content.length ? { type: 'paragraph', content } : { type: 'paragraph' }
  }

  function list(node: unknown, depth: number): RichTextList | null {
    if (!isRecord(node) || (node.type !== 'bulletList' && node.type !== 'orderedList')
      || !Array.isArray(node.content) || ancestors.has(node) || depth > 100) return null
    ancestors.add(node)
    const content: RichTextListItem[] = []
    for (const item of node.content) {
      if (!isRecord(item) || item.type !== 'listItem' || !Array.isArray(item.content)) continue
      const children: (RichTextParagraph | RichTextList)[] = []
      for (const child of item.content) {
        const cleaned = paragraph(child) ?? list(child, depth + 1)
        if (cleaned) children.push(cleaned)
      }
      if (children[0]?.type === 'paragraph') {
        content.push({ type: 'listItem', content: children as RichTextListItem['content'] })
      }
    }
    ancestors.delete(node)
    if (!content.length) return null
    if (node.type === 'bulletList') return { type: 'bulletList', content }
    const start = isRecord(node.attrs) ? node.attrs.start : undefined
    return typeof start === 'number' && Number.isSafeInteger(start) && start >= 1
      ? { type: 'orderedList', attrs: { start }, content }
      : { type: 'orderedList', content }
  }

  if (!isRecord(value) || value.type !== 'doc' || !Array.isArray(value.content)) return emptyRichText()
  const content = value.content.flatMap((node) => {
    const cleaned = paragraph(node) ?? list(node, 0)
    return cleaned ? [cleaned] : []
  })
  return content.length ? { type: 'doc', content } : emptyRichText()
}
