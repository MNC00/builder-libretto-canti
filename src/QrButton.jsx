import { useId, useState } from 'react'
import { createBookletQr } from './qrCode'

export default function QrButton({ id }) {
  const panelId = useId()
  const [open, setOpen] = useState(false)
  const [image, setImage] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function toggle() {
    if (open) { setOpen(false); return }
    setOpen(true)
    if (image) return
    setLoading(true)
    setError('')
    try { setImage(await createBookletQr(window.location.href, id)) }
    catch (failure) { setError(`Impossibile creare il QR Code: ${failure.message}`) }
    finally { setLoading(false) }
  }

  return (
    <div>
      <button type="button" className="rounded border border-slate-400 px-3 py-1" aria-expanded={open} aria-controls={panelId} onClick={toggle}>QR Code</button>
      {open && <div id={panelId} className="mt-2 grid justify-items-start gap-2">
        {loading && <p role="status">Generazione QR Code...</p>}
        {error && <p role="alert" className="text-red-700">{error}</p>}
        {image && <><img src={image} alt="QR Code del libretto" width="160" height="160" /><a className="underline" href={image} download={`libretto-${id}-qr.png`}>Scarica PNG</a></>}
      </div>}
    </div>
  )
}
