/**
 * Test end-to-end onboardingu (Playwright): wybór kraju → profil z dynamicznymi polami → wyszukiwarka.
 * Uruchomienie: serwer (npm run server) i interfejs (npx vite --port 5173), potem: node scripts/e2e-onboarding.mjs
 */
import { createRequire } from 'node:module'
// Playwright: pakiet projektu albo przeglądarka zainstalowana globalnie (require działa z dowolnego katalogu)
const { chromium } = createRequire(import.meta.url)('playwright')
const BASE = process.env.E2E_BASE ?? 'http://localhost:5173/'
const fail = (m) => { console.error('BŁĄD:', m); process.exitCode = 1 }
const b = await chromium.launch()
const page = await b.newPage({ viewport: { width: 1280, height: 900 }, locale: 'en-GB' })
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
await page.goto(BASE, { waitUntil: 'networkidle' })
await page.getByRole('radio', { name: /Germany/ }).click()
await page.getByRole('button', { name: 'Continue' }).click()
await page.waitForLoadState('networkidle')
await page.getByRole('button', { name: 'Create profile' }).first().click()
await page.waitForTimeout(500)
const legal = page.getByLabel('Legal form', { exact: false }).last()
const opts = await page.locator('select').filter({ hasText: 'eingetragener Verein' }).locator('option').allTextContents()
if (!opts.some((o) => /eingetragener Verein/.test(o))) fail('brak e.V. na liście form prawnych')
await page.locator('select').filter({ hasText: 'eingetragener Verein' }).selectOption('de_ev')
await page.waitForTimeout(300)
const text = await page.locator('main').innerText()
if (!/Register of associations number \(VR\)/.test(text)) fail('brak pola VR dla e.V.')
if (/KRS|REGON|SIRET/.test(text)) fail('pola innego kraju (KRS/REGON/SIRET) w profilu niemieckim')
await page.screenshot({ path: process.env.E2E_SHOT ?? 'e2e-profile-de.png', fullPage: false })
await page.locator('select').filter({ hasText: 'eingetragener Verein' }).selectOption('de_nev')
await page.waitForTimeout(300)
const informal = await page.locator('main').innerText()
if (/Register of associations number|Tax number \(Steuernummer\)/.test(informal)) fail('grupa nieformalna widzi pola rejestrowe/podatkowe')
if (!/does not provide registration or tax numbers/.test(informal)) fail('brak informacji dla grupy nieformalnej')
await page.goto(`${BASE}#/finansowanie`, { waitUntil: 'networkidle' })
await page.waitForTimeout(800)
const searchText = await page.locator('body').innerText()
if (!/Find funding/.test(searchText)) fail(`wyszukiwarka nie wczytała się: ${searchText.slice(0, 200)}`)
if (errors.length) fail(`błędy JS: ${errors.join('; ')}`)
console.log(process.exitCode ? 'E2E: niepowodzenie' : 'E2E: OK – onboarding DE, dynamiczne pola, grupa nieformalna, wyszukiwarka')
await b.close()
