import { useCallback, useEffect, useRef, useState } from 'react'
import { CvList } from './components/CvList'
import Editor from './Editor'
import type { Cv } from './model/types'
import { getCv, storageUnavailable } from './storage/cvStore'
import './App.css'

function routeId(route: string): string | null {
  const match = /^#\/cv\/([^/]+)$/.exec(route)
  try { return match ? decodeURIComponent(match[1]) || null : null } catch { return null }
}

function validRoute(route: string): boolean {
  return route === '#/' || route === '#' || routeId(route) !== null
}

function CvLoader({ id, onMissing, setNavigationGuard, unavailable }: {
  id: string
  onMissing: (message: string) => void
  setNavigationGuard: (guard: (() => Promise<boolean>) | null) => void
  unavailable: boolean
}) {
  const [cv, setCv] = useState<Cv | null>(null)
  useEffect(() => {
    let active = true
    getCv(id).then((result) => {
      if (!active) return
      if (result) setCv(result)
      else onMissing('Ce CV est introuvable.')
    }).catch((error: unknown) => {
      console.error('Lecture du CV impossible :', error)
      if (active) onMissing('Impossible de lire ce CV.')
    })
    return () => { active = false }
  }, [id, onMissing])
  return cv ? <Editor initialCv={cv} setNavigationGuard={setNavigationGuard} unavailable={unavailable} /> :
    <p className="route-loading">Chargement…</p>
}

function App() {
  const initialRoute = window.location.hash || '#/'
  const [route, setRoute] = useState(() => validRoute(initialRoute) ? initialRoute : '#/')
  const [message, setMessage] = useState(() => validRoute(initialRoute) ? '' : 'Ce CV est introuvable.')
  const [unavailable, setUnavailable] = useState(false)
  const guard = useRef<(() => Promise<boolean>) | null>(null)
  const routeRef = useRef(route)
  const historyIndex = useRef(0)
  const reverting = useRef(false)
  const setNavigationGuard = useCallback((value: (() => Promise<boolean>) | null) => { guard.current = value }, [])
  const onMissing = useCallback((text: string) => {
    setMessage(text)
    history.replaceState(history.state, '', '#/')
    routeRef.current = '#/'
    setRoute('#/')
  }, [])

  useEffect(() => {
    if (!window.location.hash || !validRoute(window.location.hash)) history.replaceState(null, '', '#/')
    const state = history.state
    historyIndex.current = typeof state?.vitaeIndex === 'number' ? state.vitaeIndex : 0
    history.replaceState({ ...state, vitaeIndex: historyIndex.current }, '')
    async function onRouteChange() {
      const next = window.location.hash || '#/'
      if (reverting.current) {
        reverting.current = false
        return
      }
      const state = history.state
      const nextIndex = typeof state?.vitaeIndex === 'number' ? state.vitaeIndex : historyIndex.current + 1
      if (typeof state?.vitaeIndex !== 'number') history.replaceState({ ...state, vitaeIndex: nextIndex }, '')
      if (next === routeRef.current) {
        historyIndex.current = nextIndex
        return
      }
      if (guard.current && !(await guard.current())) {
        const distance = historyIndex.current - nextIndex
        if (distance) {
          reverting.current = true
          history.go(distance)
        } else history.replaceState({ ...state, vitaeIndex: historyIndex.current }, '', routeRef.current)
        return
      }
      if ((window.location.hash || '#/') !== next) return
      historyIndex.current = nextIndex
      if (!validRoute(next)) {
        onMissing('Ce CV est introuvable.')
        return
      }
      setMessage('')
      routeRef.current = next
      setRoute(next)
    }
    function handleRouteChange() { void onRouteChange() }
    window.addEventListener('hashchange', handleRouteChange)
    return () => window.removeEventListener('hashchange', handleRouteChange)
  }, [onMissing])

  useEffect(() => {
    void storageUnavailable().then(setUnavailable)
  }, [])

  const id = routeId(route)

  return <>
    {unavailable && <div role="alert" className="storage-warning">La sauvegarde n'est pas disponible dans ce mode de navigation. Tes modifications seront perdues à la fermeture.</div>}
    {route === '#/' || route === '#' ? <CvList message={message} /> :
      id ? <CvLoader key={id} id={id} onMissing={onMissing} setNavigationGuard={setNavigationGuard} unavailable={unavailable} /> :
        <p className="route-loading">Chargement…</p>}
  </>
}

export default App
