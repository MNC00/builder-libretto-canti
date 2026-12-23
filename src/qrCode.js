import QRCode from 'qrcode'

export function bookletUrl(currentUrl, id) {
  const url = new URL(currentUrl)
  url.search = ''
  url.hash = `/libretto/${id}`
  return url.href
}

export function createBookletQr(currentUrl, id) {
  return QRCode.toDataURL(bookletUrl(currentUrl, id), { margin: 2, width: 320 })
}
