import { Fragment, type ReactNode } from 'react'
import { sanitizeRichText, type RichText, type RichTextInline, type RichTextList, type RichTextParagraph } from '../model/richText'

function renderInline(node: RichTextInline, index: number): ReactNode {
  if (node.type === 'hardBreak') return <br key={index} />

  let content: ReactNode = node.text
  for (const mark of node.marks ?? []) {
    if (mark.type === 'bold') content = <strong>{content}</strong>
    if (mark.type === 'italic') content = <em>{content}</em>
    if (mark.type === 'underline') content = <u>{content}</u>
    if (mark.type === 'link') content = <a href={mark.attrs.href} target="_blank" rel="noopener noreferrer">{content}</a>
  }
  return <Fragment key={index}>{content}</Fragment>
}

function renderBlock(node: RichTextParagraph | RichTextList, index: number): ReactNode {
  if (node.type === 'paragraph') return <p key={index}>{node.content?.map(renderInline)}</p>

  const items = node.content.map((item, itemIndex) => (
    <li key={itemIndex}>{item.content.map(renderBlock)}</li>
  ))
  return node.type === 'bulletList'
    ? <ul key={index}>{items}</ul>
    : <ol key={index} start={node.attrs?.start}>{items}</ol>
}

export function RichTextView({ value }: { value: RichText }) {
  return <div className="rich-text-view">{sanitizeRichText(value).content.map(renderBlock)}</div>
}
