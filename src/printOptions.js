export const coverFontOptions = [
  ['sans', 'Sans-serif moderno'],
  ['serif', 'Classico con grazie'],
  ['italic', 'Corsivo'],
  ['mono', 'Monospace'],
]

export const defaultCoverFonts = { heading: 'sans', title: 'sans', group: 'sans' }

export function resolvePrintOptions(format, options = {}) {
  const fontSize = options.fontSize ?? (format === 'booklet' ? 9 : 10)
  const coverFonts = { ...defaultCoverFonts, ...options.coverFonts }
  if (!Number.isFinite(fontSize) || fontSize < 8 || fontSize > 13) throw new Error('Dimensione di stampa non valida: usare da 8 a 13 pt.')
  if (Object.values(coverFonts).some((font) => !coverFontOptions.some(([value]) => value === font))) {
    throw new Error('Font di copertina non valido.')
  }
  return { fontSize, coverFonts }
}
