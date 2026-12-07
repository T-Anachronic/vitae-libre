import { useEffect, useId, useState, type ReactNode } from 'react'
import { EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { Placeholder } from '@tiptap/extensions'
import { sanitizeRichText, type RichText } from '../model/richText'
import type { CvLanguage } from '../model/types'

function validHref(href: string): string | null {
  const doc = sanitizeRichText({
    type: 'doc',
    content: [{ type: 'paragraph', content: [{ type: 'text', text: 'lien', marks: [{ type: 'link', attrs: { href } }] }] }],
  })
  const paragraph = doc.content[0]
  if (paragraph?.type !== 'paragraph') return null
  const text = paragraph.content?.[0]
  if (text?.type !== 'text') return null
  const mark = text.marks?.find((item) => item.type === 'link')
  return mark?.type === 'link' ? mark.attrs.href : null
}

const extensions = [
  StarterKit.configure({
    heading: false,
    blockquote: false,
    code: false,
    codeBlock: false,
    horizontalRule: false,
    strike: false,
    link: {
      openOnClick: false,
      isAllowedUri: (href) => validHref(href) !== null,
    },
  }),
  Placeholder.configure({ placeholder: 'Saisissez votre texte…' }),
]

type ToolButtonProps = {
  label: string
  pressed?: boolean
  disabled?: boolean
  onClick: () => void
  children: ReactNode
}

function ToolButton({ label, pressed, disabled, onClick, children }: ToolButtonProps) {
  return (
    <button
      type="button"
      className="rich-text-toolbar-button"
      aria-label={label}
      aria-pressed={pressed}
      disabled={disabled}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
    >
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        {children}
      </svg>
    </button>
  )
}

export function RichTextEditor({ value, onChange, label, language }: {
  value: RichText
  onChange: (value: RichText) => void
  label: string
  language: CvLanguage
}) {
  const [linkOpen, setLinkOpen] = useState(false)
  const [linkValue, setLinkValue] = useState('')
  const [linkError, setLinkError] = useState(false)
  const labelId = useId()

  const editor = useEditor({
    extensions,
    content: sanitizeRichText(value),
    autofocus: false,
    shouldRerenderOnTransaction: true,
    editorProps: { attributes: { class: 'rich-text-content', role: 'textbox', 'aria-multiline': 'true', 'aria-labelledby': labelId, lang: language, spellcheck: 'true' } },
    onUpdate: ({ editor: current }) => onChange(sanitizeRichText(current.getJSON())),
  })

  useEffect(() => {
    if (!editor || editor.isDestroyed) return
    editor.setOptions({ editorProps: { attributes: {
      class: 'rich-text-content', role: 'textbox', 'aria-multiline': 'true', 'aria-labelledby': labelId, lang: language, spellcheck: 'true',
    } } })
  }, [editor, labelId, language])

  useEffect(() => {
    // L'éditeur n'est pas encore affiché : on attend, sinon Tiptap lève une erreur et la page devient blanche.
    if (!editor || !editor.isInitialized || editor.isDestroyed) return
    const next = sanitizeRichText(value)
    if (JSON.stringify(sanitizeRichText(editor.getJSON())) === JSON.stringify(next)) return
    const { from, to } = editor.state.selection
    const focused = editor.isFocused
    editor.commands.setContent(next, { emitUpdate: false })
    if (focused) {
      const end = editor.state.doc.content.size
      editor.commands.setTextSelection({ from: Math.min(from, end), to: Math.min(to, end) })
    }
  }, [editor, value])

  function showLink() {
    if (!editor) return
    setLinkValue(editor.getAttributes('link').href ?? '')
    setLinkError(false)
    setLinkOpen(true)
  }

  function saveLink() {
    if (!editor) return
    const href = validHref(linkValue)
    if (!href) {
      setLinkError(true)
      return
    }
    editor.chain().focus().extendMarkRange('link').setLink({ href }).run()
    setLinkOpen(false)
  }

  return (
    <div className="rich-text-editor">
      <span className="rich-text-label" id={labelId}>{label}</span>
      <div className="rich-text-toolbar" role="toolbar" aria-label={`Mise en forme : ${label}`}>
        <ToolButton label="Gras" pressed={editor?.isActive('bold') ?? false} disabled={!editor} onClick={() => editor?.chain().focus().toggleBold().run()}><path d="M7 4h6a4 4 0 0 1 0 8H7zm0 8h7a4 4 0 0 1 0 8H7z" /></ToolButton>
        <ToolButton label="Italique" pressed={editor?.isActive('italic') ?? false} disabled={!editor} onClick={() => editor?.chain().focus().toggleItalic().run()}><path d="M10 4h8M6 20h8M15 4 9 20" /></ToolButton>
        <ToolButton label="Souligné" pressed={editor?.isActive('underline') ?? false} disabled={!editor} onClick={() => editor?.chain().focus().toggleUnderline().run()}><path d="M6 4v7a6 6 0 0 0 12 0V4M5 21h14" /></ToolButton>
        <ToolButton label="Liste à puces" pressed={editor?.isActive('bulletList') ?? false} disabled={!editor} onClick={() => editor?.chain().focus().toggleBulletList().run()}><path d="M9 5h11M9 12h11M9 19h11M4 5h.01M4 12h.01M4 19h.01" strokeWidth="3" /></ToolButton>
        <ToolButton label="Liste numérotée" pressed={editor?.isActive('orderedList') ?? false} disabled={!editor} onClick={() => editor?.chain().focus().toggleOrderedList().run()}><path d="M10 5h10M10 12h10M10 19h10M4 4h1v4M3 8h4M3 14c0-2 4-2 4 0 0 1-4 3-4 4h4" /></ToolButton>
        <ToolButton label="Lien" pressed={editor?.isActive('link') ?? false} disabled={!editor} onClick={showLink}><path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2" /></ToolButton>
        <ToolButton label="Annuler" disabled={!editor?.can().undo()} onClick={() => editor?.chain().focus().undo().run()}><path d="M9 7 4 12l5 5M4 12h10a6 6 0 0 1 6 6" /></ToolButton>
        <ToolButton label="Rétablir" disabled={!editor?.can().redo()} onClick={() => editor?.chain().focus().redo().run()}><path d="m15 7 5 5-5 5m5-5H10a6 6 0 0 0-6 6" /></ToolButton>
      </div>
      {linkOpen && (
        <div className="rich-text-link-popup" onKeyDown={(event) => {
          if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); setLinkOpen(false); editor?.commands.focus() }
        }}>
          <label>
            Adresse du lien
            <input type="text" value={linkValue} onChange={(event) => { setLinkValue(event.target.value); setLinkError(false) }} onKeyDown={(event) => {
              if (event.key === 'Enter') { event.preventDefault(); saveLink() }
            }} aria-invalid={linkError} />
          </label>
          {linkError && <p role="alert">Saisissez une adresse https://, http:// ou mailto: valide.</p>}
          <button type="button" onClick={saveLink}>Appliquer</button>
          <button type="button" onClick={() => { editor?.chain().focus().extendMarkRange('link').unsetLink().run(); setLinkOpen(false) }}>Retirer</button>
          <button type="button" onClick={() => setLinkOpen(false)}>Fermer</button>
        </div>
      )}
      <EditorContent editor={editor} />
    </div>
  )
}
