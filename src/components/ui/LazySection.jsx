import { Suspense, useEffect, useState } from 'react'
import ErrorBoundary from './ErrorBoundary'

/**
 * Wraps a React.lazy() module so its bundle isn't requested until the
 * target section scrolls into view. The initial import() is deferred
 * until the IntersectionObserver fires, cutting the critical JS payload
 * by whatever the lazy child contributes.
 *
 * `fallback` shows while waiting; `StaticFallback` renders instead of
 * the error boundary if the chunk can't be fetched (offline-first
 * friendly — nothing crashes).
 */
const IDLE = () => null

export default function LazySection({ loader, fallback, StaticFallback = IDLE, id }) {
  const [Comp, setComp] = useState(null)
  const [failed, setFailed] = useState(false)
  const fired = useState(() => ({ current: false }))[0]

  useEffect(() => {
    const el = document.getElementById(id)
    const fetchNow = () => {
      const p = loader()
      p.then((m) => setComp(() => m.default)).catch(() => setFailed(true))
    }
    if (!el || !('IntersectionObserver' in window)) {
      // No anchor available or no observer support — hydrate immediately.
      fetchNow()
      return
    }
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (fired.current || !entry.isIntersecting) return
        fired.current = true
        obs.disconnect()
        fetchNow()
      },
      { threshold: 0.12, rootMargin: '0px 0px -10% 0px' },
    )
    obs.observe(el)
    return () => obs.disconnect()
  }, [id, loader, fired])

  if (failed) return <StaticFallback />
  if (Comp === null) return fallback ?? null

  return (
    <Suspense fallback={fallback}>
      <ErrorBoundary><Comp /></ErrorBoundary>
    </Suspense>
  )
}
