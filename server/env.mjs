/**
 * Wczytuje plik .env z katalogu projektu (wbudowane process.loadEnvFile, bez zależności).
 * Importowany jako pierwszy w server/index.mjs, więc zmienne są gotowe, zanim inne moduły je odczytają.
 * Działa tylko przy uruchomieniu serwera (nie w testach); zmienne już ustawione w systemie mają pierwszeństwo.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const entry = process.argv[1] ? path.resolve(process.argv[1]) : ''
if (entry === path.join(here, 'index.mjs')) {
  const file = path.resolve(here, '..', '.env')
  if (fs.existsSync(file) && typeof process.loadEnvFile === 'function') {
    try { process.loadEnvFile(file) } catch (e) { console.error(`Nie udało się wczytać pliku .env: ${e.message}`) }
  }
}
