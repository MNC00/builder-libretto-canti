import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

const WorkGuardContext = createContext(null)

export function WorkGuardProvider({ children }) {
  const [statuses, setStatuses] = useState({})
  const setStatus = useCallback((id, status) => {
    setStatuses((previous) => {
      if (status === null) {
        if (!(id in previous)) return previous
        const next = { ...previous }
        delete next[id]
        return next
      }
      if (previous[id]?.dirty === status.dirty && previous[id]?.busy === status.busy) return previous
      return { ...previous, [id]: status }
    })
  }, [])
  const dirty = Object.values(statuses).some((status) => status.dirty)
  const busy = Object.values(statuses).some((status) => status.busy)
  const confirmLeave = useCallback(() => {
    if (busy) return false
    return !dirty || window.confirm('Ci sono modifiche non salvate o risultati da recuperare. Abbandonare il lavoro?')
  }, [busy, dirty])

  useEffect(() => {
    if (!dirty && !busy) return undefined
    const warn = (event) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty, busy])

  const value = useMemo(() => ({ setStatus, confirmLeave, busy }), [setStatus, confirmLeave, busy])
  return <WorkGuardContext.Provider value={value}>{children}</WorkGuardContext.Provider>
}

export function useWorkGuard() {
  return useContext(WorkGuardContext)
}

export function useWorkStatus(id, dirty, busy) {
  const { setStatus } = useWorkGuard()
  useEffect(() => {
    setStatus(id, { dirty, busy })
  }, [setStatus, id, dirty, busy])
  useEffect(() => () => setStatus(id, null), [setStatus, id])
}
