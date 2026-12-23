import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { extractPositionedLines, orderPositionedLines, withoutPageMargins } from './pdfLines'

GlobalWorkerOptions.workerSrc = workerUrl

export async function extractPdf(file) {
  const task = getDocument({ data: await file.arrayBuffer() })
  try {
    const document = await task.promise
    const pages = []
    for (let number = 1; number <= document.numPages; number += 1) {
      try {
        const page = await document.getPage(number)
        const content = await page.getTextContent()
        const layout = withoutPageMargins(orderPositionedLines(extractPositionedLines(content.items)), page.view)
        pages.push({ number, lines: layout.map((line) => line.text), layout })
      } catch (error) {
        pages.push({ number, error: error.message })
      }
    }
    return pages
  } finally {
    await task.destroy()
  }
}
