import normalUrl from '@fontsource/noto-sans/files/noto-sans-latin-400-normal.woff?url'
import boldUrl from '@fontsource/noto-sans/files/noto-sans-latin-700-normal.woff?url'
import italicUrl from '@fontsource/noto-sans/files/noto-sans-latin-400-italic.woff?url'
import boldItalicUrl from '@fontsource/noto-sans/files/noto-sans-latin-700-italic.woff?url'
import { generatePdf } from './generatePdf'

export async function downloadPdf(model, format = 'a4') {
  const urls = { normal: normalUrl, bold: boldUrl, italic: italicUrl, boldItalic: boldItalicUrl }
  const entries = await Promise.all(Object.entries(urls).map(async ([name, url]) => {
    const response = await fetch(url)
    if (!response.ok) throw new Error(`Impossibile caricare il font ${name} (HTTP ${response.status}).`)
    return [name, await response.arrayBuffer()]
  }))
  const bytes = await generatePdf(model, Object.fromEntries(entries), format)
  const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }))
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
