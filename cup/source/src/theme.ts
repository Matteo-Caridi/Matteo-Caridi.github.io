export type Theme = 'system' | 'light' | 'dark'

const storageKey = 'cup:theme'

export function readTheme(): Theme {
  try {
    const saved = localStorage.getItem(storageKey)
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    // The theme can still change when storage is unavailable.
  }
  return 'system'
}

export function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme
  try {
    localStorage.setItem(storageKey, theme)
  } catch {
    // The preference remains active for this visit.
  }
}

