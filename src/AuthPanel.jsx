import { useState } from 'react'
import { supabase } from './supabaseClient'
import SongManager from './SongManager'
import PdfImport from './PdfImport'
import BookletManager from './BookletManager'
import { useWorkGuard } from './WorkGuard'
import { downloadBackup } from './backup'

export default function AuthPanel({ session }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [catalogVersion, setCatalogVersion] = useState(0)
  const [section, setSection] = useState('songs')
  const { busy, confirmLeave } = useWorkGuard()

  async function signIn(event) {
    event.preventDefault()
    setPending(true)
    setError('')
    try {
      const { error: authError } = await supabase.auth.signInWithPassword({ email, password })
      if (authError) throw authError
      setPassword('')
    } catch (authError) {
      setError(`Accesso non riuscito: ${authError.message}`)
    } finally {
      setPending(false)
    }
  }

  async function signOut() {
    if (!confirmLeave()) return
    setPending(true)
    setError('')
    try {
      const { error: authError } = await supabase.auth.signOut()
      if (authError) throw authError
    } catch (authError) {
      setError(`Uscita non riuscita: ${authError.message}`)
    } finally {
      setPending(false)
    }
  }

  async function exportBackup() {
    setPending(true)
    setError('')
    try { await downloadBackup(supabase) }
    catch (failure) { setError(`Backup non riuscito: ${failure.message}`) }
    finally { setPending(false) }
  }

  if (session) {
    return (
      <section className="mt-8" aria-labelledby="gestione-titolo">
        <h2 id="gestione-titolo" className="text-xl font-semibold">Gestione</h2>
        <p className="mt-2">Accesso effettuato come {session.user.email}.</p>
        {error && <p className="mt-4 text-red-700" role="alert">{error}</p>}
        <button className="mt-4 rounded bg-slate-800 px-4 py-2 text-white disabled:opacity-50" onClick={signOut} disabled={pending || busy}>
          Esci
        </button>
        <button type="button" className="ml-2 mt-4 rounded border border-slate-400 px-4 py-2 disabled:opacity-50" onClick={exportBackup} disabled={pending || busy}>
          {pending ? 'Attendere...' : 'Esporta Backup JSON'}
        </button>
        <nav className="management-nav" aria-label="Sezioni di gestione">
          {[['songs', 'Archivio canti'], ['import', 'Importa PDF'], ['booklets', 'Libretti']].map(([id, label]) => (
            <button type="button" key={id} disabled={busy} aria-current={section === id ? 'page' : undefined}
              onClick={() => { if (section !== id && confirmLeave()) setSection(id) }}>{label}</button>
          ))}
        </nav>
        {section === 'songs' && <SongManager catalogVersion={catalogVersion} />}
        {section === 'import' && <PdfImport onSaved={() => setCatalogVersion((value) => value + 1)} />}
        {section === 'booklets' && <BookletManager catalogVersion={catalogVersion} />}
      </section>
    )
  }

  return (
    <section className="mt-8" aria-labelledby="accesso-titolo">
      <h2 id="accesso-titolo" className="text-xl font-semibold">Accesso gestione</h2>
      <p className="mt-2 text-slate-600">Riservato ai membri invitati del gruppo.</p>
      <form className="mt-4 grid max-w-sm gap-4" onSubmit={signIn}>
        <label className="grid gap-1">
          Email
          <input className="rounded border border-slate-400 px-3 py-2" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
        </label>
        <label className="grid gap-1">
          Password
          <input className="rounded border border-slate-400 px-3 py-2" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
        </label>
        {error && <p className="text-red-700" role="alert">{error}</p>}
        <button className="rounded bg-slate-800 px-4 py-2 text-white disabled:opacity-50" type="submit" disabled={pending}>
          {pending ? 'Accesso in corso...' : 'Accedi'}
        </button>
      </form>
    </section>
  )
}
