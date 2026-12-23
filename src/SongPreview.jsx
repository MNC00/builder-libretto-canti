import { useEffect, useRef } from 'react'
import SongContent from './SongContent'

export default function SongPreview({ song, onClose }) {
  const dialog = useRef(null)
  useEffect(() => {
    const element = dialog.current
    element.showModal()
    return () => { if (element.open) element.close() }
  }, [])
  return (
    <dialog ref={dialog} onClose={onClose} aria-labelledby="preview-title" className="song-preview-dialog max-h-[85vh] w-full max-w-2xl overflow-auto rounded border border-slate-400 p-5 backdrop:bg-black/50">
      <div className="flex items-center justify-between gap-3">
        <h4 id="preview-title" className="text-lg font-semibold">{song.titolo}</h4>
        <button type="button" className="rounded border border-slate-400 px-3 py-1" onClick={onClose} autoFocus>Chiudi</button>
      </div>
      <div className="mt-4"><SongContent content={song.canti_con_accordi?.contenuto ?? song.contenuto} showChords={Boolean(song.canti_con_accordi)} /></div>
    </dialog>
  )
}
