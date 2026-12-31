import { useState, useSyncExternalStore } from 'react'
import { readStorage, writeStorage } from '../browserStorage.ts'
import { useText } from '../i18n.ts'
import './ThemeSwitcher.css'

type Theme = 'light' | 'dark'

// index.html reads the same key before the first paint.
const STORAGE_KEY = 'theme'

const systemDarkQuery = window.matchMedia('(prefers-color-scheme: dark)')

function subscribeToSystemTheme(onChange: () => void) {
  systemDarkQuery.addEventListener('change', onChange)

  return () => systemDarkQuery.removeEventListener('change', onChange)
}

function readSystemTheme(): Theme {
  return systemDarkQuery.matches ? 'dark' : 'light'
}

function readChosenTheme(): Theme | null {
  const storedTheme = readStorage(STORAGE_KEY)
  if (storedTheme === 'light' || storedTheme === 'dark') {
    return storedTheme
  }

  return null
}

export function ThemeSwitcher() {
  const text = useText()
  const systemTheme = useSyncExternalStore(subscribeToSystemTheme, readSystemTheme)
  const [chosenTheme, setChosenTheme] = useState(readChosenTheme)
  const currentTheme = chosenTheme ?? systemTheme
  const isDark = currentTheme === 'dark'

  function switchTheme() {
    const nextTheme = isDark ? 'light' : 'dark'
    setChosenTheme(nextTheme)
    document.documentElement.style.colorScheme = nextTheme
    writeStorage(STORAGE_KEY, nextTheme)
  }

  return (
    <button
      type="button"
      className="theme-button"
      aria-label={text.darkTheme}
      title={text.darkTheme}
      aria-pressed={isDark}
      onClick={switchTheme}
    >
      <span aria-hidden="true">{isDark ? '☀️' : '🌙'}</span>
    </button>
  )
}
