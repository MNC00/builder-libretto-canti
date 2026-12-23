const sectionTypes = new Set(['strofa', 'ritornello', 'speciale'])
const fragmentTypes = new Set(['testo', 'accordo'])

function invalidContent() {
  throw new Error('Il contenuto del canto non può essere rappresentato fedelmente nell’editor.')
}

export function toEditorDocument(content) {
  if (!Array.isArray(content)) invalidContent()
  let text = ''
  const sections = content.map((section, sectionIndex) => {
    if (!section || !sectionTypes.has(section.tipo) || !Array.isArray(section.righe)) invalidContent()
    if (sectionIndex) text += '\n\n'
    const lines = section.righe.map((line, lineIndex) => {
      if (!Array.isArray(line)) invalidContent()
      if (lineIndex) text += '\n'
      const fragments = line.map((fragment) => {
        if (!fragment || !fragmentTypes.has(fragment.tipo) || typeof fragment.valore !== 'string' || /[\r\n]/u.test(fragment.valore)) invalidContent()
        const start = text.length
        text += fragment.valore
        return { start, end: text.length, original: structuredClone(fragment) }
      })
      return { fragments }
    })
    return { original: structuredClone(section), lines }
  })
  return { text, sections }
}

export function fromEditorDocument(document) {
  if (!document || typeof document.text !== 'string' || !Array.isArray(document.sections)) invalidContent()
  let cursor = 0
  const sections = document.sections.map((section, sectionIndex) => {
    if (!section || !section.original || !sectionTypes.has(section.original.tipo) || !Array.isArray(section.lines)) invalidContent()
    if (sectionIndex) {
      if (document.text.slice(cursor, cursor + 2) !== '\n\n') invalidContent()
      cursor += 2
    }
    const lines = section.lines.map((line, lineIndex) => {
      if (!line || !Array.isArray(line.fragments)) invalidContent()
      if (lineIndex) {
        if (document.text[cursor] !== '\n') invalidContent()
        cursor += 1
      }
      return line.fragments.map((fragment) => {
        if (!fragment || !fragment.original || !fragmentTypes.has(fragment.original.tipo) ||
            fragment.start !== cursor || !Number.isInteger(fragment.end) ||
            fragment.end < cursor || fragment.end > document.text.length) invalidContent()
        const value = document.text.slice(cursor, fragment.end)
        if (/[\r\n]/u.test(value)) invalidContent()
        cursor = fragment.end
        return { ...structuredClone(fragment.original), valore: value }
      })
    })
    return { ...structuredClone(section.original), righe: lines }
  })
  if (cursor !== document.text.length) invalidContent()
  return sections
}

export function toRichDocument(content) {
  const document = toEditorDocument(content)
  if (!document.sections.length || document.sections.some((section) => !section.lines.length)) invalidContent()
  if (content.some((section) => Object.keys(section).some((key) => key !== 'tipo' && key !== 'righe') ||
      section.righe.some((line) => line.some((fragment) => (fragment.tipo === 'accordo' && !fragment.valore) ||
        Object.keys(fragment).some((key) => key !== 'tipo' && key !== 'valore'))))) invalidContent()
  return {
    type: 'doc',
    content: document.sections.flatMap((section, index) => section.lines.map((line) => ({
      type: 'paragraph',
      attrs: { sectionId: String(index), sectionType: section.original.tipo },
      content: line.fragments.filter((fragment) => fragment.end > fragment.start).map((fragment) => ({
        type: 'text',
        text: document.text.slice(fragment.start, fragment.end),
        ...(fragment.original.tipo === 'accordo' ? { marks: [{ type: 'chord' }] } : {}),
      })),
    }))),
  }
}

export function fromRichDocument(document) {
  if (!document || document.type !== 'doc' || !Array.isArray(document.content)) invalidContent()
  const sections = []
  let previousId
  for (const paragraph of document.content) {
    if (paragraph.type !== 'paragraph' || !sectionTypes.has(paragraph.attrs?.sectionType)) invalidContent()
    const sectionId = paragraph.attrs.sectionId
    if (!sections.length || sectionId !== previousId || sections.at(-1).tipo !== paragraph.attrs.sectionType) {
      sections.push({ tipo: paragraph.attrs.sectionType, righe: [] })
    }
    previousId = sectionId
    const lines = [[]]
    for (const node of paragraph.content ?? []) {
      if (node.type === 'hardBreak') {
        lines.push([])
        continue
      }
      if (node.type !== 'text' || typeof node.text !== 'string' || /[\r\n]/u.test(node.text)) invalidContent()
      if (node.marks?.some((mark) => mark.type !== 'chord')) invalidContent()
      lines.at(-1).push({ tipo: node.marks?.some((mark) => mark.type === 'chord') ? 'accordo' : 'testo', valore: node.text })
    }
    sections.at(-1).righe.push(...lines)
  }
  if (!sections.length) invalidContent()
  return sections
}

export function textOnlyContent(content) {
  const hasChords = content.some((section) => section.righe.some((line) => line.some((part) => part.tipo === 'accordo')))
  return content.map((section) => ({
    ...section,
    righe: section.righe.flatMap((line) => {
      const text = line.filter((fragment) => fragment.tipo === 'testo')
      const hasChord = line.some((fragment) => fragment.tipo === 'accordo')
      if (hasChord && !text.some((fragment) => fragment.valore.trim())) return []
      if (!hasChords) return [text]
      const joined = text.map((fragment) => fragment.valore).join('')
      const removed = [...joined.matchAll(/(?<=\p{L})\s+-\s+(?=\p{L})/gu)]
      let offset = 0
      return [text.map((fragment) => {
        const start = offset
        offset += fragment.valore.length
        let value = ''
        for (let index = start; index < offset; index += 1) {
          if (!removed.some((match) => index >= match.index && index < match.index + match[0].length)) value += joined[index]
        }
        return { ...fragment, valore: value }
      })]
    }),
  }))
}
