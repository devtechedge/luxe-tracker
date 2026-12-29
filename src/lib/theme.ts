// ============================================================
// THEME - dark/light mode with localStorage persistence
// Synchronized with <html data-theme> via useSyncExternalStore so the
// blocking boot script and React never disagree on first paint.
// ============================================================
"use client"

import { useCallback, useSyncExternalStore } from 'react'

export type Theme = 'dark' | 'light'
const STORAGE_KEY = 'luxe-tracker:theme'

function readDomTheme(): Theme {
  if (typeof document === 'undefined') return 'dark'
  return document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark'
}

function applyTheme(theme: Theme) {
  if (typeof document === 'undefined') return
  document.documentElement.setAttribute('data-theme', theme)
  document.documentElement.style.colorScheme = theme
}

function persistTheme(theme: Theme) {
  try {
    localStorage.setItem(STORAGE_KEY, theme)
  } catch {}
}

const listeners = new Set<() => void>()
let subscribedGlobal = false

function notifyAll() {
  for (const listener of listeners) listener()
}

function handleStorage(event: StorageEvent) {
  if (event.key !== STORAGE_KEY) return
  const next: Theme = event.newValue === 'light' ? 'light' : 'dark'
  applyTheme(next)
  notifyAll()
}

function handleMediaChange(event: MediaQueryListEvent) {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored === 'dark' || stored === 'light') return
  } catch {}
  applyTheme(event.matches ? 'light' : 'dark')
  notifyAll()
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  if (!subscribedGlobal && typeof window !== 'undefined') {
    subscribedGlobal = true
    window.addEventListener('storage', handleStorage)
    window.matchMedia?.('(prefers-color-scheme: light)')?.addEventListener('change', handleMediaChange)
  }
  return () => {
    listeners.delete(listener)
  }
}

function getServerTheme(): Theme {
  return 'dark'
}

function subscribeHydrated(): () => void {
  return () => {}
}

export function useTheme() {
  const theme = useSyncExternalStore(subscribe, readDomTheme, getServerTheme)
  // Client-only gate without setState-in-effect: false on server HTML, true on mount commit.
  const hydrated = useSyncExternalStore(
    subscribeHydrated,
    () => true,
    () => false
  )

  const setTheme = useCallback((next: Theme) => {
    persistTheme(next)
    applyTheme(next)
    notifyAll()
  }, [])

  const toggle = useCallback(() => {
    // Read the live DOM attribute so a click never toggles a stale closure.
    const next: Theme = readDomTheme() === 'dark' ? 'light' : 'dark'
    setTheme(next)
  }, [setTheme])

  return { theme, setTheme, toggle, hydrated }
}
