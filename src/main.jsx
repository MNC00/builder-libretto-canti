import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import AuthPanel from './AuthPanel'
import PublicApp from './PublicApp'
import { supabase } from './supabaseClient'
import './style.css'

function App() {
  const [auth, setAuth] = useState({ loading: true, session: null, error: '' })
  const [showManagement, setShowManagement] = useState(false)

  useEffect(() => {
    let active = true
    let receivedEvent = false
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      receivedEvent = true
      if (active) setAuth({ loading: false, session, error: '' })
    })

    supabase.auth.getSession().then(({ data, error }) => {
      if (!active || receivedEvent) return
      if (error) {
        setAuth({ loading: false, session: null, error: `Impossibile leggere la sessione: ${error.message}` })
      } else {
        setAuth({ loading: false, session: data.session, error: '' })
      }
    }).catch((error) => {
      if (active && !receivedEvent) setAuth({ loading: false, session: null, error: `Impossibile leggere la sessione: ${error.message}` })
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <h1 className="text-3xl font-bold">Archivio canti</h1>
      <nav className="mt-6" aria-label="Navigazione principale">
        <button className="rounded border border-slate-400 px-4 py-2" onClick={() => setShowManagement(!showManagement)}>
          {showManagement ? 'Torna alla home' : 'Gestione'}
        </button>
      </nav>
      {showManagement && auth.loading && <p className="mt-8">Verifica della sessione...</p>}
      {showManagement && auth.error && <p className="mt-8 text-red-700" role="alert">{auth.error}</p>}
      {showManagement && !auth.loading && !auth.error && <AuthPanel session={auth.session} />}
      {!showManagement && <PublicApp />}
    </main>
  )
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
