import { PDFDocument } from 'pdf-lib'
import fontkit from '@pdf-lib/fontkit'
import { chordSegments, parseChordLine } from './chordLine.js'
import { resolvePrintOptions } from './printOptions.js'

function wrap(parts, font, boldFont, maxWidth, fontSize) {
  const lines = [[]]
  let used = 0
  for (const part of parts) {
    const activeFont = part.bold ? boldFont : font
    for (const token of part.text.match(/\s+|\S+/gu) ?? []) {
      let remaining = token
      while (remaining) {
        if (used > 0 && activeFont.widthOfTextAtSize(remaining, fontSize) > maxWidth - used && !/^\s+$/u.test(remaining)) {
          lines.push([])
          used = 0
          continue
        }
        const characters = Array.from(remaining)
        let low = 0
        let high = characters.length
        while (low < high) {
          const middle = Math.ceil((low + high) / 2)
          if (activeFont.widthOfTextAtSize(characters.slice(0, middle).join(''), fontSize) <= maxWidth - used) low = middle
          else high = middle - 1
        }
        const length = low
        if (length === 0 && used > 0) {
          lines.push([])
          used = 0
          continue
        }
        if (length === 0) throw new Error('Un carattere non può essere impaginato nel PDF.')
        const text = characters.slice(0, length).join('')
        const segmentWidth = activeFont.widthOfTextAtSize(text, fontSize)
        lines.at(-1).push({ text, font: activeFont, width: segmentWidth })
        used += segmentWidth
        remaining = characters.slice(length).join('')
        if (remaining) { lines.push([]); used = 0 }
      }
    }
  }
  return lines
}

export async function generatePdf(model, fontBytes, format = 'a4', options = {}) {
  if (!['a4', 'booklet'].includes(format)) throw new Error('Formato PDF non valido.')
  const { fontSize, coverFonts } = resolvePrintOptions(format, options)
  const lineHeight = fontSize * 1.35
  const booklet = format === 'booklet'
  const width = booklet ? 841.89 / 2 : 595.276
  const height = booklet ? 595.276 : 841.89
  const margin = booklet ? 14 * 72 / 25.4 : 34.016
  const topMargin = booklet ? 12 * 72 / 25.4 : margin
  const gap = 22.677
  const columns = booklet ? 1 : 2
  const columnWidth = (width - 2 * margin - (columns - 1) * gap) / columns
  const document = await PDFDocument.create()
  document.registerFontkit(fontkit)
  const fonts = {
    normal: await document.embedFont(fontBytes.normal, { subset: true }),
    bold: await document.embedFont(fontBytes.bold, { subset: true }),
    italic: await document.embedFont(fontBytes.italic, { subset: true }),
    boldItalic: await document.embedFont(fontBytes.boldItalic, { subset: true }),
  }
  const coverFont = {}
  for (const name of new Set(Object.values(coverFonts))) {
    if (name === 'sans') coverFont[name] = { normal: fonts.normal, bold: fonts.bold }
    else if (name === 'italic') coverFont[name] = { normal: fonts.italic, bold: fonts.boldItalic }
    else {
      if (!fontBytes[`${name}Normal`] || !fontBytes[`${name}Bold`]) throw new Error(`Font di copertina ${name} non disponibile.`)
      coverFont[name] = {
        normal: await document.embedFont(fontBytes[`${name}Normal`], { subset: true }),
        bold: await document.embedFont(fontBytes[`${name}Bold`], { subset: true }),
      }
    }
  }
  const bottomMargin = booklet
    ? topMargin + Math.max(...Object.values(fonts).map((font) => font.heightAtSize(fontSize) - font.heightAtSize(fontSize, { descender: false })))
    : margin
  let page = document.addPage([width, height])

  function center(text, y, font, desiredSize) {
    const textWidth = font.widthOfTextAtSize(text, desiredSize)
    const size = textWidth > width - 2 * margin ? desiredSize * (width - 2 * margin) / textWidth : desiredSize
    page.drawText(text, { x: (width - font.widthOfTextAtSize(text, size)) / 2, y, size, font })
  }

  const headingFont = coverFont[coverFonts.heading].normal
  const titleFont = coverFont[coverFonts.title].bold
  const groupFont = coverFont[coverFonts.group].normal
  center(model.heading, height - topMargin - 12, headingFont, 11)
  center(model.title1, height / 2 + 5, titleFont, 24)
  center(model.title2, height / 2 - 27, titleFont, 24)
  center(model.group, booklet ? topMargin + groupFont.heightAtSize(11) - groupFont.heightAtSize(11, { descender: false }) : margin, groupFont, 11)

  let column = 0
  let y = height - topMargin
  function nextPage() {
    page = document.addPage([width, height])
    column = 0
    y = height - topMargin
  }
  function nextColumn() {
    if (column + 1 < columns) {
      column += 1
      y = height - topMargin
    } else {
      nextPage()
    }
  }
  function x() { return margin + column * (columnWidth + gap) }
  function ensure(size) { if (y - size < bottomMargin) nextColumn() }
  function drawWrapped(lines) {
    for (const line of lines) {
      ensure(lineHeight)
      let currentX = x()
      y -= lineHeight
      for (const part of line) {
        page.drawText(part.text, { x: currentX, y, size: fontSize, font: part.font })
        currentX += part.width
      }
    }
  }

  function songLines(line, base, showChords) {
    const { characters, chords } = parseChordLine(line)
    if (!showChords || !chords.length) {
      return wrap([{ text: characters.join(''), bold: false }], base, fonts.bold, columnWidth, fontSize)
        .map((parts) => ({ parts, height: lineHeight }))
    }
    const rows = [{ cells: [], height: lineHeight * 2 }]
    let used = 0
    for (const { text, chord } of chordSegments(characters, chords)) {
      const chordWidth = fonts.bold.widthOfTextAtSize(chord, fontSize)
      const chordSize = chordWidth > columnWidth ? fontSize * columnWidth / chordWidth : fontSize
      const cellWidth = Math.max(base.widthOfTextAtSize(text, fontSize), Math.min(chordWidth, columnWidth))
      if (used > 0 && used + cellWidth > columnWidth) {
        rows.push({ cells: [], height: lineHeight * 2 })
        used = 0
      }
      rows.at(-1).cells.push({ text, chord, chordSize, width: cellWidth, font: base })
      used += cellWidth
    }
    return rows
  }

  function drawSongLines(lines, scale = 1) {
    for (const line of lines) {
      if (!booklet) ensure(line.height)
      y -= line.height * scale
      let currentX = x()
      if (line.parts) {
        for (const part of line.parts) {
          page.drawText(part.text, { x: currentX, y, size: fontSize * scale, font: part.font })
          currentX += part.width * scale
        }
      } else {
        for (const cell of line.cells) {
          if (cell.chord) page.drawText(cell.chord, { x: currentX, y: y + lineHeight * scale, size: cell.chordSize * scale, font: fonts.bold })
          if (cell.text) page.drawText(cell.text, { x: currentX, y, size: fontSize * scale, font: cell.font })
          currentX += cell.width * scale
        }
      }
    }
  }

  if (model.songs.length) nextPage()
  for (const song of model.songs) {
    const title = wrap([{ text: `${song.number}. ${song.title.toLocaleUpperCase('it-IT')}`, bold: true }], fonts.bold, fonts.bold, columnWidth, fontSize)
    const moment = song.moment ? wrap([{ text: song.moment, bold: true }], fonts.bold, fonts.bold, columnWidth, fontSize) : []
    ensure((moment.length + title.length + 1) * lineHeight)
    drawWrapped(moment)
    drawWrapped(title)
    y -= 3
    for (const section of song.content) {
      const base = section.tipo === 'ritornello' ? fonts.bold : section.tipo === 'speciale' ? fonts.italic : fonts.normal
      const lines = section.righe.flatMap((line) => songLines(line, base, song.chords !== false))
      const blockHeight = lines.reduce((total, line) => total + line.height, 0)
      const availableHeight = height - topMargin - bottomMargin
      const scale = booklet && blockHeight > availableHeight ? availableHeight / blockHeight : 1
      const scaledHeight = blockHeight * scale
      if ((booklet || blockHeight <= availableHeight) && y - scaledHeight < bottomMargin) nextColumn()
      drawSongLines(lines, scale)
      y -= 8
    }
    y -= 5
  }

  const indexStart = document.getPageCount()
  nextPage()
  page.drawText('INDICE ALFABETICO', { x: margin, y: y - lineHeight, size: fontSize, font: fonts.bold })
  y -= lineHeight + 8
  for (const song of model.index) {
    const lines = wrap([{ text: song.title.toLocaleUpperCase('it-IT'), bold: false }], fonts.normal, fonts.bold, columnWidth - 28, fontSize)
    const blockHeight = lines.length * lineHeight
    if (blockHeight <= height - topMargin - bottomMargin && y - blockHeight < bottomMargin) nextColumn()
    for (let index = 0; index < lines.length; index += 1) {
      ensure(lineHeight)
      y -= lineHeight
      if (index === 0) page.drawText(String(song.number), { x: x(), y, size: fontSize, font: fonts.bold })
      let currentX = x() + 28
      for (const part of lines[index]) {
        page.drawText(part.text, { x: currentX, y, size: fontSize, font: part.font })
        currentX += part.width
      }
    }
  }
  if (!booklet) return document.save()

  const imposed = await PDFDocument.create()
  const logicalPages = await imposed.embedPdf(await document.save(), Array.from({ length: document.getPageCount() }, (_, index) => index))
  const totalPages = Math.ceil(logicalPages.length / 4) * 4
  const pages = [
    ...logicalPages.slice(0, indexStart),
    ...Array(totalPages - logicalPages.length).fill(null),
    ...logicalPages.slice(indexStart),
  ]
  for (let i = 0; i < totalPages / 2; i += 1) {
    const [left, right] = i % 2 === 0 ? [totalPages - i - 1, i] : [i, totalPages - i - 1]
    const sheet = imposed.addPage([width * 2, height])
    if (pages[left]) sheet.drawPage(pages[left], { x: 0, y: 0, width, height })
    if (pages[right]) sheet.drawPage(pages[right], { x: width, y: 0, width, height })
  }
  return imposed.save()
}
