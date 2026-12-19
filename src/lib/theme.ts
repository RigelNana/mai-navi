import { useCallback, useEffect, useState } from 'react'

export type ThemeMode = 'light' | 'dark'

const STORAGE_KEY = 'mainavi.theme'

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

  const toggle = useCallback(() => {
    setMode((prev) => {
      const next: ThemeMode = prev === 'dark' ? 'light' : 'dark'
      syncDomTheme(next, true)
      try {
        localStorage.setItem(STORAGE_KEY, next)
      } catch {}
      return next
    })
  }, [])

  return { mode, toggle }
}
