export default function CatalogControls({ search, setSearch, type, setType, letter, setLetter, sort, setSort, counts, letters, management = false }) {
  const filters = [['all', 'Tutti'], ['chords', 'Con accordi'], ['text', 'Solo testo']]
  if (management) filters.push(['unused', 'Mai usati'])
  return (
    <div className="grid gap-3">
      <label className="grid gap-1 font-semibold">Cerca per titolo o testo
        <input className="input-control" type="search" value={search} onChange={(event) => { setSearch(event.target.value); setLetter('') }} placeholder="Cerca un canto" />
      </label>
      <div className="flex flex-wrap gap-2" aria-label="Filtri canti">
        {filters.map(([value, label]) => <button key={value} type="button" className={`rounded-full border px-3 py-1 text-sm ${type === value ? 'bg-slate-800 text-white' : 'border-slate-400'}`} aria-pressed={type === value}
          onClick={() => { setType(value); setLetter('') }}>{label} ({counts[value]})</button>)}
      </div>
      <nav className="flex flex-wrap gap-1" aria-label="Filtra per iniziale">
        <button type="button" className="rounded border px-2" aria-pressed={!letter} onClick={() => setLetter('')}>Tutte</button>
        {'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map((value) => <button key={value} type="button" className="rounded border px-2 disabled:opacity-30" disabled={!letters.has(value)}
          aria-pressed={letter === value} onClick={() => setLetter(letter === value ? '' : value)}>{value}</button>)}
      </nav>
      <label className="grid max-w-xs gap-1 text-sm">Ordina
        <select className="input-control" value={sort} onChange={(event) => setSort(event.target.value)}>
          <option value="title">A-Z</option>
          <option value="recent">Più recenti</option>
          <option value="used">Più usati</option>
        </select>
      </label>
    </div>
  )
}
