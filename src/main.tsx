import React from 'react'
import ReactDOM from 'react-dom/client'
import '@fontsource-variable/inter'
import './index.css'
import App from './App'
import { applyTheme, watchSystemTheme } from './lib/theme'
import { setEdition } from './lib/edition'

applyTheme()
watchSystemTheme()
// Safari na iOS uruchamia :active (reakcja na dotknięcie) tylko przy zarejestrowanym touchstart
document.addEventListener('touchstart', () => {}, { passive: true })

// edycja (polska / europejska) pochodzi z serwera – ustawiamy ją przed pierwszym renderem; bez serwera: edycja polska
const boot = () => ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
const ctl = new AbortController()
setTimeout(() => ctl.abort(), 2500)
fetch('/api/health', { signal: ctl.signal }).then((r) => r.json()).then((h) => setEdition(h?.edition)).catch(() => setEdition('pl')).finally(boot)
