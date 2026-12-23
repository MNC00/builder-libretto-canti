import normalUrl from '@fontsource/noto-sans/files/noto-sans-latin-400-normal.woff?url'
import boldUrl from '@fontsource/noto-sans/files/noto-sans-latin-700-normal.woff?url'
import italicUrl from '@fontsource/noto-sans/files/noto-sans-latin-400-italic.woff?url'
import boldItalicUrl from '@fontsource/noto-sans/files/noto-sans-latin-700-italic.woff?url'
import serifNormalUrl from '@fontsource/noto-serif/files/noto-serif-latin-400-normal.woff?url'
import serifBoldUrl from '@fontsource/noto-serif/files/noto-serif-latin-700-normal.woff?url'
import monoNormalUrl from '@fontsource/noto-sans-mono/files/noto-sans-mono-latin-400-normal.woff?url'
import monoBoldUrl from '@fontsource/noto-sans-mono/files/noto-sans-mono-latin-700-normal.woff?url'
import { generatePdf } from './generatePdf'
import { resolvePrintOptions } from './printOptions'

async function createPdfUrl(model, format, options) {
  const urls = { normal: normalUrl, bold: boldUrl, italic: italicUrl, boldItalic: boldItalicUrl }
  const { coverFonts } = resolvePrintOptions(format, options)
  if (Object.values(coverFonts).includes('serif')) Object.assign(urls, { serifNormal: serifNormalUrl, serifBold: serifBoldUrl })
  if (Object.values(coverFonts).includes('mono')) Object.assign(urls, { monoNormal: monoNormalUrl, monoBold: monoBoldUrl })
  const entries = await Promise.all(Object.entries(urls).map(async ([name, url]) => {
    const response = await fetch(url)
    if (!response.ok) throw new Error(`Impossibile caricare il font ${name} (HTTP ${response.status}).`)
    return [name, await response.arrayBuffer()]
  }))
  const bytes = await generatePdf(model, Object.fromEntries(entries), format, options)
  return URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }))
}

export async function downloadPdf(model, format = 'a4', options = {}) {
  const url = await createPdfUrl(model, format, options)
  const link = document.createElement('a')
  link.href = url
  link.download = format === 'booklet' ? 'libretto-opuscolo-a5.pdf' : 'libretto.pdf'
  try {
    document.body.append(link)
    link.click()
  } finally {
    link.remove()
    setTimeout(() => URL.revokeObjectURL(url), 60000)
  }
}

export async function openPdf(model, format, target, options = {}) {
  const url = await createPdfUrl(model, format, options)
  try {
    if (target.closed) throw new Error('La finestra di stampa è stata chiusa.')
    target.location.href = url
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 600000)
  }
}
