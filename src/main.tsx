import React from 'react'
import ReactDOM from 'react-dom/client'
import '@fontsource-variable/inter'
import './index.css'
import App from './App'
import { applyTheme, watchSystemTheme } from './lib/theme'
import { loadRegion } from './lib/edition'

applyTheme()
watchSystemTheme()
// Safari na iOS uruchamia :active (reakcja na dotknięcie) tylko przy zarejestrowanym touchstart
document.addEventListener('touchstart', () => {}, { passive: true })

// kraj i język wybiera użytkownik (zapis w przeglądarce); serwer podpowiada tylko domyślną edycję, zanim użytkownik wybierze
const boot = () => ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
const ctl = new AbortController()
setTimeout(() => ctl.abort(), 2500)
fetch('/api/health', { signal: ctl.signal }).then((r) => r.json()).then((h) => loadRegion(h?.edition)).catch(() => loadRegion(null)).finally(boot)
