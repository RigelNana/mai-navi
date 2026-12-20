import { useCallback, useEffect, useState, type MouseEvent } from 'react'
import { flushSync } from 'react-dom'

export type ThemeMode = 'light' | 'dark'

const STORAGE_KEY = 'mainavi.theme'

type ViewTransitionDocument = Document & {
  startViewTransition?: (updateCallback: () => void) => {
    ready: Promise<void>
  }
}

function syncDomTheme(mode: ThemeMode, disableTransitions = false) {
  const root = document.documentElement
  if (disableTransitions) {
    root.classList.add('theme-switching')
  }
  root.classList.toggle('dark', mode === 'dark')
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', mode === 'dark' ? '#0d0e11' : '#f7f7f5')

  if (disableTransitions) {
    // Force synchronous style flush so all surfaces switch in one atomic paint frame
    void root.offsetHeight
    requestAnimationFrame(() => root.classList.remove('theme-switching'))
  }
}

export function useTheme() {
  const [mode, setMode] = useState<ThemeMode>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) === 'dark' ? 'dark' : 'light'
    } catch {
      return 'light'
    }
  })

  useEffect(() => {
    syncDomTheme(mode, false)
  }, [])

  const toggle = useCallback(
    (e?: MouseEvent<HTMLElement>) => {
      const next: ThemeMode = mode === 'dark' ? 'light' : 'dark'
      const commit = () => {
        syncDomTheme(next, true)
        try {
          localStorage.setItem(STORAGE_KEY, next)
        } catch {}
        flushSync(() => setMode(next))
      }

      const doc = document as ViewTransitionDocument
      const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      if (!doc.startViewTransition || reduceMotion) {
        commit()
        return
      }

      let x = window.innerWidth - 48
      let y = 28
      if (e?.currentTarget) {
        const rect = e.currentTarget.getBoundingClientRect()
        x = rect.left + rect.width / 2
        y = rect.top + rect.height / 2
      } else if (e) {
        x = e.clientX
        y = e.clientY
      }
      const endRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y),
      )

      const transition = doc.startViewTransition(commit)
      transition.ready
        .then(() => {
          document.documentElement.animate(
            {
              clipPath: [
                `circle(0px at ${x}px ${y}px)`,
                `circle(${endRadius}px at ${x}px ${y}px)`,
              ],
            },
            {
              duration: 420,
              easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
              pseudoElement: '::view-transition-new(root)',
            },
          )
        })
        .catch(() => {})
    },
    [mode],
  )

  return { mode, toggle }
}
