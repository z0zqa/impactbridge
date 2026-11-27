import React from 'react'
import ReactDOM from 'react-dom/client'
import '@fontsource-variable/inter'
import './index.css'
import App from './App'
import { applyTheme, watchSystemTheme } from './lib/theme'

applyTheme()
watchSystemTheme()
// Safari na iOS uruchamia :active (reakcja na dotknięcie) tylko przy zarejestrowanym touchstart
document.addEventListener('touchstart', () => {}, { passive: true })

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
