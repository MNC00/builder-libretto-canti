const sectionTypes = new Set(['strofa', 'ritornello', 'speciale'])

function invalid(message) {
  throw new Error(message || 'Il contenuto non è rappresentabile nella vista raw.')
}

function escapeText(value) {
  return value.replace(/[\\[\]{}]/gu, '\\$&')
}

export function toChordProSections(content) {
  if (!Array.isArray(content) || !content.length) invalid()
  return content.map((section) => {
    if (!section || !sectionTypes.has(section.tipo) || !Array.isArray(section.righe) ||
        !section.righe.length || Object.keys(section).some((key) => key !== 'tipo' && key !== 'righe')) invalid()
    const lines = section.righe.map((line) => {
      if (!Array.isArray(line)) invalid()
      return line.map((part) => {
        if (!part || !['testo', 'accordo'].includes(part.tipo) || typeof part.valore !== 'string' ||
            /[\r\n]/u.test(part.valore) || Object.keys(part).some((key) => key !== 'tipo' && key !== 'valore')) invalid()
        if (part.tipo === 'testo') return escapeText(part.valore)
        if (!part.valore || /[\[\]\\]/u.test(part.valore)) invalid()
        return `[${part.valore}]`
      }).join('')
    })
    return { tipo: section.tipo, text: lines.join('\n'), original: structuredClone(section) }
  })
}

export function fromChordProSections(sections) {
  if (!Array.isArray(sections) || !sections.length) invalid()
  return sections.map((section) => {
    if (!section || !sectionTypes.has(section.tipo) || typeof section.text !== 'string' || /\r/u.test(section.text)) invalid()
    if (section.original && section.original.tipo === section.tipo &&
        toChordProSections([section.original])[0].text === section.text) return structuredClone(section.original)
    const righe = section.text.split('\n').map((line) => {
      if (/^\s*\{[^}]*\}\s*$/u.test(line)) invalid('Le direttive ChordPro non sono supportate.')
      const parts = []
      let text = ''
      const flush = () => {
        if (text) parts.push({ tipo: 'testo', valore: text })
        text = ''
      }
      for (let index = 0; index < line.length; index += 1) {
        const character = line[index]
        if (character === '\\') {
          const next = line[index + 1]
          if (!next || !'\\[]{}'.includes(next)) invalid('Escape non valido nella vista raw.')
          text += next
          index += 1
        } else if (character === '[') {
          const end = line.indexOf(']', index + 1)
          if (end < 0) invalid('Accordo non chiuso nella vista raw.')
          const chord = line.slice(index + 1, end)
          if (!chord || /[\[\]\\]/u.test(chord)) invalid('Accordo non valido nella vista raw.')
          flush()
          parts.push({ tipo: 'accordo', valore: chord })
          index = end
        } else if (character === ']') {
          invalid('Parentesi non preceduta da escape nella vista raw.')
        } else {
          text += character
        }
      }
      flush()
      return parts.length ? parts : [{ tipo: 'testo', valore: '' }]
    })
    return { tipo: section.tipo, righe }
  })
}
