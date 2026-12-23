import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import AuthPanel from './AuthPanel'
import PublicApp from './PublicApp'
import { supabase } from './supabaseClient'
import { WorkGuardProvider, useWorkGuard } from './WorkGuard'
import logo from './logo.jpg'
import './style.css'

function App() {
  const [auth, setAuth] = useState({ loading: true, session: null, error: '' })
  const [showManagement, setShowManagement] = useState(false)
  const { busy, confirmLeave } = useWorkGuard()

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
    <div className="app-shell">
      <header className="site-header">
        <div className="site-header-inner">
          <div className="site-brand">
            <img className="site-logo" src={logo} alt="Logo Progetto Giovani Stimmatini" />
            <div>
              <p className="site-eyebrow">Progetto Giovani Stimmatini</p>
              <h1>Archivio canti</h1>
            </div>
          </div>
          <nav aria-label="Navigazione principale">
            <button type="button" className="nav-button" disabled={busy}
              onClick={() => { if (!showManagement || confirmLeave()) setShowManagement(!showManagement) }}>
              {showManagement ? 'Torna alla home' : 'Gestione'}
            </button>
          </nav>
        </div>
      </header>
      <main className="app-content">
        {showManagement && auth.loading && <p className="mt-8">Verifica della sessione...</p>}
        {showManagement && auth.error && <p className="mt-8 text-red-700" role="alert">{auth.error}</p>}
        {showManagement && !auth.loading && !auth.error && <AuthPanel session={auth.session} />}
        {!showManagement && <PublicApp />}
      </main>
    </div>
  )
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <WorkGuardProvider><App /></WorkGuardProvider>
  </React.StrictMode>,
)
