import { Mark, Node, mergeAttributes } from '@tiptap/core'
import { EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { fromRichDocument, toRichDocument } from './songEditorModel'

const buttonStyle = 'rounded border border-slate-400 px-3 py-1 disabled:opacity-50'

const SongParagraph = Node.create({
  name: 'paragraph',
  group: 'block',
  content: 'inline*',
  addAttributes() {
    return {
      sectionId: { default: null },
      sectionType: { default: 'strofa' },
    }
  },
  parseHTML() { return [{ tag: 'p' }] },
  renderHTML({ HTMLAttributes }) {
    const type = HTMLAttributes.sectionType
    return ['p', { class: `song-editor-${type}` }, 0]
  },
})

const Chord = Mark.create({
  name: 'chord',
  parseHTML() { return [{ tag: 'span[data-chord]' }] },
  renderHTML({ HTMLAttributes }) {
    return ['span', mergeAttributes(HTMLAttributes, { 'data-chord': '', class: 'song-editor-chord' }), 0]
  },
})

const extensions = [
  StarterKit.configure({
    paragraph: false,
    bold: false,
    italic: false,
    strike: false,
    code: false,
    codeBlock: false,
    heading: false,
    bulletList: false,
    orderedList: false,
    listItem: false,
    blockquote: false,
    horizontalRule: false,
    link: false,
    underline: false,
  }),
  SongParagraph,
  Chord,
]

export default function RichSongEditor({ song, setSong }) {
  const editor = useEditor({
    extensions,
    content: toRichDocument(song.contenuto),
    editorProps: { attributes: { 'aria-label': 'Testo e accordi del canto', role: 'textbox', 'aria-multiline': 'true' } },
    onUpdate: ({ editor: current }) => {
      const content = fromRichDocument(current.getJSON())
      setSong((previous) => ({ ...previous, contenuto: content }))
    },
  })

  if (!editor) return null
  const applySection = (sectionType) => editor.chain().focus().updateAttributes('paragraph', { sectionType }).run()
  return (
    <div className="grid gap-2">
      <p className="font-semibold">Testo e accordi</p>
      <p className="text-sm text-slate-600">Scrivi o incolla il canto. Seleziona un testo e usa i pulsanti per indicare il tipo di sezione o un accordo.</p>
      <div className="flex flex-wrap gap-2" role="toolbar" aria-label="Formattazione del canto">
        <button type="button" className={buttonStyle} onMouseDown={(event) => event.preventDefault()} onClick={() => applySection('strofa')}>Strofa</button>
        <button type="button" className={buttonStyle} onMouseDown={(event) => event.preventDefault()} onClick={() => applySection('ritornello')}>Ritornello</button>
        <button type="button" className={buttonStyle} onMouseDown={(event) => event.preventDefault()} onClick={() => applySection('speciale')}>Parte speciale</button>
        <button type="button" className={buttonStyle} onMouseDown={(event) => event.preventDefault()} onClick={() => editor.chain().focus().toggleMark('chord').run()}>Accordo / testo</button>
      </div>
      <EditorContent editor={editor} className="song-editor" />
    </div>
  )
}
