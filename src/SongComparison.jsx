import SongContent from './SongContent'

export default function SongComparison({ left, right, leftAction, rightAction }) {
  return (
    <div className="mt-3 grid gap-3 md:grid-cols-2">
      {[{ song: left, action: leftAction }, { song: right, action: rightAction }].map(({ song, action }, index) => (
        <section key={index} className="min-w-0 rounded border border-slate-300 bg-white p-3">
          <h5 className="font-semibold">{song.label}: {song.titolo}</h5>
          <p className="my-2 text-sm"><span className="rounded bg-slate-200 px-2 py-1">{song.chords ? 'Con accordi' : 'Solo testo'}</span>
            {song.usage !== undefined && <> · {song.contenuto.filter((section) => section.tipo === 'strofa').length} strofe · {song.usage} libretti</>}
          </p>
          <div className="song-comparison-scroll max-h-80 overflow-auto text-sm" tabIndex={0} role="region" aria-label={`Testo ${song.label}`}><SongContent content={song.contenuto} showChords /></div>
          {action}
        </section>
      ))}
    </div>
  )
}
