import { createPortal } from 'react-dom'
import SongContent from './SongContent'

export default function PrintBooklet({ model, options }) {
  return createPortal(
    <div id="print-root" aria-hidden="true" style={{ '--print-font-size': `${options.fontSize}pt` }}>
      <section className="print-cover">
        <div className={`print-cover-heading print-cover-font-${options.coverFonts.heading}`}>{model.heading}</div>
        <h1 className={`print-cover-title print-cover-font-${options.coverFonts.title}`}><span>{model.title1}</span><span>{model.title2}</span></h1>
        <div className={`print-cover-group print-cover-font-${options.coverFonts.group}`}>{model.group}</div>
      </section>
      <section className="print-songs">
        {model.songs.map((song) => (
          <article key={song.id}>
            {song.moment && <p className="print-moment">{song.moment}</p>}
            <h2>{song.number}. {song.title.toLocaleUpperCase('it-IT')}</h2>
            <SongContent content={song.content} showChords={song.chords} />
          </article>
        ))}
      </section>
      <section className="print-index">
        <h2>INDICE ALFABETICO</h2>
        <div className="print-index-columns">
          {model.index.map((song) => <div className="print-index-item" key={song.id}><strong>{song.number}</strong><span>{song.title.toLocaleUpperCase('it-IT')}</span></div>)}
        </div>
      </section>
    </div>,
    document.body,
  )
}
