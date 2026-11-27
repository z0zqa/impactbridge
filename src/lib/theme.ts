/** Wygląd: systemowy (domyślnie), jasny albo ciemny. Wybór to wygoda tego urządzenia – trzymany lokalnie. */
export type ThemePref = 'system' | 'light' | 'dark'
const KEY = 'ib_theme'

export function getThemePref(): ThemePref {
  try { const v = localStorage.getItem(KEY); return v === 'light' || v === 'dark' ? v : 'system' } catch { return 'system' }
}
const systemDark = () => window.matchMedia('(prefers-color-scheme: dark)').matches

export function applyTheme(pref: ThemePref = getThemePref(), animate = false) {
  const root = document.documentElement
  const dark = pref === 'dark' || (pref === 'system' && systemDark())
  if (animate) { root.classList.add('theme-anim'); setTimeout(() => root.classList.remove('theme-anim'), 300) }
  root.classList.toggle('dark', dark)
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0E1524' : '#FAF8F4')
}

export function setThemePref(pref: ThemePref) {
  try { if (pref === 'system') localStorage.removeItem(KEY); else localStorage.setItem(KEY, pref) } catch { /* brak dostępu */ }
  applyTheme(pref, true)
}

/** Reaguje na zmianę motywu systemu, gdy wybrano „systemowy”. */
export function watchSystemTheme() {
  const mq = window.matchMedia('(prefers-color-scheme: dark)')
  const h = () => { if (getThemePref() === 'system') applyTheme('system', true) }
  mq.addEventListener?.('change', h)
}
