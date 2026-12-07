import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { Cv } from '../model/types'
import { saveCv, storageUnavailable } from '../storage/cvStore'

export function useAutoSave(cv: Cv) {
  const [status, setStatus] = useState<'saving' | 'saved' | 'failed'>('saved')
  const [savedAt, setSavedAt] = useState(() => new Date(cv.updatedAt))
  const latest = useRef(cv)
  const persisted = useRef<Cv | null>(cv)
  const inFlight = useRef<{ cv: Cv; promise: Promise<boolean> } | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const mounted = useRef(true)
  useLayoutEffect(() => { latest.current = cv }, [cv])

  const flush = useCallback(() => {
    if (timer.current) clearTimeout(timer.current)
    timer.current = null
    const snapshot = latest.current
    if (snapshot === persisted.current) return inFlight.current?.cv === snapshot ? inFlight.current.promise : Promise.resolve(true)
    persisted.current = snapshot
    if (mounted.current) setStatus('saving')
    const promise = saveCv(snapshot).then(async () => {
      if (await storageUnavailable()) return true
      if (mounted.current && latest.current === snapshot) {
        setSavedAt(new Date())
        setStatus('saved')
      }
      return true
    }).catch((error: unknown) => {
      console.error('Échec de la sauvegarde :', error)
      if (persisted.current === snapshot) persisted.current = null
      if (mounted.current && latest.current === snapshot) setStatus('failed')
      return false
    })
    inFlight.current = { cv: snapshot, promise }
    return promise
  }, [])

  useEffect(() => {
    if (cv === persisted.current) return
    setStatus('saving')
    timer.current = setTimeout(() => { void flush() }, 800)
    return () => { if (timer.current) clearTimeout(timer.current) }
  }, [cv, flush])

  useEffect(() => {
    mounted.current = true
    function onVisibilityChange() { if (document.visibilityState === 'hidden') void flush() }
    function onPageHide() { void flush() }
    document.addEventListener('visibilitychange', onVisibilityChange)
    window.addEventListener('pagehide', onPageHide)
    return () => {
      mounted.current = false
      document.removeEventListener('visibilitychange', onVisibilityChange)
      window.removeEventListener('pagehide', onPageHide)
      void flush()
    }
  }, [flush])

  return { status, savedAt, retry: flush, flush }
}
