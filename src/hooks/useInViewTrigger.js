import { useEffect, useRef, useState } from 'react'

/**
 * Hook that mirrors useReveal's timing — fires once the target crosses
 * ~12 % into view with a small bottom margin so the header has appeared.
 * Returns `[isReady, ref]`; callers attach `ref` to their DOM node and
 * read `isReady` to decide whether to render the heavy child.
 */
export default function useInViewTrigger({ threshold = 0.12, rootMargin = '0px 0px -10% 0px' } = {}) {
  const [ready, setReady] = useState(false)
  const ref = useRef(null)
  const alive = useRef(true)

  useEffect(() => {
    const el = ref.current
    if (!el || !('IntersectionObserver' in window)) {
      setReady(true)
      return
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && alive.current) {
          obs.disconnect()
          setReady(true)
        }
      },
      { threshold, rootMargin },
    )
    obs.observe(el)
    return () => {
      alive.current = false
      obs.disconnect()
    }
  }, [threshold, rootMargin])

  return [ready, ref]
}
