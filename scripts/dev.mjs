/**
 * Tryb deweloperski: serwer API (port 8787) i interfejs Vite (port 5173) razem – bez dodatkowych zależności.
 * Zatrzymanie (Ctrl+C) kończy oba procesy.
 */
import { spawn } from 'node:child_process'

const procs = [
  spawn(process.execPath, ['--experimental-sqlite', '--disable-warning=ExperimentalWarning', 'server/index.mjs'], { stdio: 'inherit', env: process.env }),
  spawn(process.platform === 'win32' ? 'npx.cmd' : 'npx', ['vite'], { stdio: 'inherit', env: process.env, shell: process.platform === 'win32' }),
]
const stop = () => { for (const p of procs) p.kill('SIGTERM'); process.exit() }
process.on('SIGINT', stop); process.on('SIGTERM', stop)
for (const p of procs) p.on('exit', (code) => { if (code) { console.error(`\nProces zakończył się błędem (kod ${code}) – zatrzymuję tryb deweloperski.`); stop() } })
