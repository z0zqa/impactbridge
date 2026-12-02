/**
 * RYGORYSTYCZNY TEST E2E TŁUMACZEŃ I STABILNOŚCI (Playwright)
 * Kraje PL / DE / FR × języki EN / PL × wszystkie ekrany (z demo „Srebrny Krok”, edytorem wniosku i jego zakładkami,
 * oceną wniosku, modułem Sieć i przełącznikiem regionu). Błąd testu, gdy:
 *  - strona rzuci wyjątek (pageerror) albo pokaże ekran błędu,
 *  - <html lang> nie zgadza się z wybranym językiem,
 *  - w wersji EN elementy interfejsu (nawigacja, przyciski, zakładki, nagłówki, etykiety pól, placeholdery, aria-label)
 *    zawierają polskie słowa spoza danych (nazwy naborów, organizacji, miejsc – lista DATA poniżej),
 *  - w wersji PL elementy interfejsu zawierają typowe angielskie słowa interfejsu.
 * Uruchomienie: serwer (npm run server) i interfejs (npx vite --port 5173), potem: node scripts/e2e-i18n.mjs
 */
import { createRequire } from 'node:module'
import fs from 'node:fs'
const { chromium } = createRequire(import.meta.url)('playwright')
const BASE = (process.env.E2E_BASE ?? 'http://localhost:5173/') + '#'
const ROUTES = ['/', '/profil', '/finansowanie', '/grantodawcy', '/granty', '/wnioski', '/asystent', '/baza', '/wiedza', '/ustawienia', '/siec', '/siec/start']
const PL_CHARS = /[ąęśćżźńłóĄĘŚĆŻŹŃŁÓ]/
const EN_UI = /\b(Save|Cancel|Search|Delete|Continue|Back|Next|Settings|Profile|Apply|Close|Open|Edit|Upload|Download)\b/
// (stara lista nazw – tylko jako pomoc diagnostyczna, wyrocznia korzysta z korpusu danych)
const DATA_HINT = /Srebrny Krok|Pole Możliwości|Praga|Pragi|Łódź|Łodzi|Bałut|Warszaw|Kraków|Gdańsk|Aktywne Dzieciństwo|Sąsiedzk|Warsztatownia|Żyrardów|NOWEFIO|PROO|Priorytet|Ścieżka|Korpus Solidarności|Erasmus|pożytku|ustawy|Ustawa|Rozporządzenie|Fundusz|Fundacj|Stowarzyszeni|Seniorzy|seniorów|Senior|Makroregion|Wolontariatu|Dz\.U\.|województw|dolnośląskie|kujawsko|lubelskie|lubuskie|łódzkie|małopolskie|mazowieckie|opolskie|podkarpackie|podlaskie|pomorskie|śląskie|świętokrzyskie|warmińsko|wielkopolskie|zachodniopomorskie|Formularz online|Mały grant|Otwarty konkurs|inicjatyw|Pomorski|Gmina|gminy|WFOŚiGW|Polski|Polska|Polskie|Formularz/
// dane demo Sieci (tworzone przez serwer) – część trafia do przeglądarki tylko jako fragmenty odpowiedzi
const SERVER_DATA = ['server/network/demo.mjs'].map((f) => { try { return fs.readFileSync(f, 'utf8') } catch { return '' } }).join(' ')
const failures = []
// wyrocznia jak w testach jednostkowych: polskie słowo w EN jest w porządku tylko, gdy pochodzi z danych (razem z sąsiadem)
const SPLIT = /[\s,;:()[\]„”"“‘’«»/·–—]+/
const norm = (t) => ' ' + t.toLowerCase().replace(/\\n|\\"|[\s,;:.!?…()[\]„”"“‘’«»/·–—]+/g, ' ') + ' '
const PL_STOP_1 = /^(nie|jest|oraz|lub|albo|dla|przez|czy|jako|tylko|brak|naboru|wniosku|wniosek|profilu|projektu|dotacji|organizacji|jeśli|aby|które|który|która|należy|uzupełnij|sprawdź|dodaj|pobierz|wybierz|zapisz|termin|kwota)$/i
function polishLeaks(text, corpus, raw = '') {
  // cytaty ze źródeł („…”) i znaczniki formularza [UZUPEŁNIJ: …] są celowo w oryginale – wycinamy je przed analizą
  text = text.replace(/„[^”]*(”|$)/g, ' ').replace(/\[(UZUPEŁNIJ|DO WERYFIKACJI)[^\]]*\]/g, ' ')
  const words = text.split(SPLIT).filter(Boolean).map((w) => w.replace(/[.!?…]+$/, ''))
  const out = []
  words.forEach((w, i) => {
    if (!(PL_CHARS.test(w) || PL_STOP_1.test(w))) return
    const prev = words[i - 1], next = words[i + 1]
    const plN = (v) => !!v && PL_CHARS.test(v)
    // całe pole danych (np. miasto „Łódź”, województwo „łódzkie”) – wartość zapisana w danych w całości
    const wholeValue = raw.includes(`"${w}"`) || raw.includes(`'${w}'`)
    const ok = wholeValue || (prev && corpus.includes(norm(`${prev} ${w}`).trim())) || (next && corpus.includes(norm(`${w} ${next}`).trim())) || (corpus.includes(norm(w)) && !plN(prev) && !plN(next))
    if (!ok) out.push(w)
  })
  return out
}
const fail = (ctx, m) => { failures.push(`[${ctx}] ${m}`) }

const b = await chromium.launch()
let checkedScreens = 0, checkedElements = 0
for (const country of ['PL', 'DE', 'FR']) for (const lang of ['en', 'pl']) {
  const tag = `${country}/${lang}`
  const page = await b.newPage({ viewport: { width: 1280, height: 900 } })
  page.on('pageerror', (e) => fail(tag, `wyjątek strony: ${e.message}`))
  // korpus danych: każda odpowiedź API (nabory, grantodawcy, Sieć…) – tekst z danych może być po polsku
  const apiCorpus = []
  page.on('response', async (r) => { try { if (/\/api\//.test(r.url()) && /json/.test(r.headers()['content-type'] ?? '')) apiCorpus.push(await r.text()) } catch { /* odpowiedź strumieniowa */ } })
  await page.goto(BASE + '/')
  await page.evaluate(([c, l]) => { localStorage.clear(); localStorage.setItem('ib_region', JSON.stringify({ country: c, lang: l })) }, [country, lang])
  await page.reload(); await page.waitForTimeout(800) // sama zmiana # nie przeładowuje aplikacji – język wczytuje się przy starcie
  await page.goto(BASE + '/demo/srebrny-krok'); await page.waitForTimeout(2500)
  // korpus danych statycznych: moduły danych aplikacji (przez serwer deweloperski) + baza wiedzy
  const staticCorpus = await page.evaluate(async () => {
    const mods = ['/src/forms/templates.ts', '/src/data/opportunities.ts', '/src/knowledge/programmes.ts', '/src/data/demoSenior.ts', '/src/data/demoProfile.ts', '/src/data/bestPractices.ts', '/src/data/legal.ts', '/src/lib/org/config.ts', '/src/lib/network/vocab.json', '/src/components/network/index.tsx']
    const parts = []
    for (const m of mods) { try { const x = await import(/* @vite-ignore */ m); parts.push(JSON.stringify(x, (k, v) => (typeof v === 'function' ? undefined : v))) } catch (e) { parts.push('') } }
    try { parts.push(await (await fetch('/knowledge/manifest.json')).text()) } catch { /* brak bazy wiedzy */ }
    return parts.join(' ')
  })
  const rawOf = async () => staticCorpus + ' ' + SERVER_DATA + ' ' + apiCorpus.join(' ')
  const corpusOf = async () => norm(staticCorpus + ' ' + SERVER_DATA + ' ' + apiCorpus.join(' ') + ' ' + await page.evaluate(() => JSON.stringify(Object.fromEntries(Object.entries(localStorage)))))

  const audit = async (name) => {
    checkedScreens++
    const where = `${tag} ${name}`
    const htmlLang = await page.evaluate(() => document.documentElement.lang)
    if (htmlLang !== lang) fail(where, `<html lang="${htmlLang}">, oczekiwano ${lang}`)
    const body = await page.locator('body').innerText().catch(() => '')
    if (/Something went wrong on this screen|Coś poszło nie tak/.test(body)) fail(where, 'ekran błędu')
    const ui = await page.evaluate(() => {
      const out = []
      // KAŻDY widoczny węzeł tekstowy (z tekstem bezpośrednim elementu), poza cytatami oznaczonymi lang="pl"
      const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
      const byEl = new Map()
      for (let n = tw.nextNode(); n; n = tw.nextNode()) {
        const el = n.parentElement
        if (!el || el.closest('script,style,[lang="pl"]') || !el.getClientRects().length) continue
        const t = n.textContent.replace(/\s+/g, ' ').trim()
        if (t && /\p{L}{2,}/u.test(t)) byEl.set(el, ((byEl.get(el) ?? '') + ' ' + t).trim())
      }
      for (const t of byEl.values()) out.push(t)
      for (const el of document.querySelectorAll('option')) out.push(el.textContent.trim())
      for (const el of document.querySelectorAll('[placeholder],[aria-label],[title]')) for (const a of ['placeholder', 'aria-label', 'title']) { const v = el.getAttribute(a); if (v) out.push(v) }
      return Array.from(new Set(out))
    })
    checkedElements += ui.length
    const corpus = lang === 'en' ? await corpusOf() : ''
    const raw = lang === 'en' ? await rawOf() : ''
    for (const t of ui) {
      if (lang === 'en') for (const w of polishLeaks(t, corpus, raw)) fail(where, `polski tekst interfejsu: „${w}” w „${t.replace(/\s+/g, ' ').slice(0, 100)}”`)
      if (lang === 'pl' && EN_UI.test(t) && !/ImpactBridge|Erasmus|English|Funding & Tenders|nordic walking/i.test(t)) fail(where, `angielski tekst interfejsu: „${t.slice(0, 100)}”`)
    }
  }

  for (const r of ROUTES) { await page.goto(BASE + r); await page.waitForTimeout(900); await audit(r) }

  // wniosek: nabór z katalogu → szkic → wszystkie zakładki → ocena
  if (country === 'PL') {
    await page.goto(BASE + '/finansowanie/aktywne-dziecinstwo'); await page.waitForTimeout(1000); await audit('szczegóły naboru')
    const start = page.getByRole('button', { name: lang === 'en' ? /Prepare application|Continue application/ : /Przygotuj wniosek|Kontynuuj wniosek/ }).first()
    if (await start.count()) {
      await start.click(); await page.waitForTimeout(800)
      const anyway = page.getByRole('button', { name: lang === 'en' ? 'Create a draft anyway' : 'Utwórz szkic mimo to' })
      if (await anyway.count()) { await anyway.click(); await page.waitForTimeout(800) }
      for (const t of await page.getByRole('tab').allTextContents()) { await page.getByRole('tab', { name: t.trim() }).first().click().catch(() => {}); await page.waitForTimeout(600); await audit(`zakładka ${t.trim()}`) }
      const id = page.url().split('/wnioski/')[1]?.split('/')[0]
      if (id) { await page.goto(BASE + `/wnioski/${id}/ocena`); await page.waitForTimeout(1500); await audit('ocena wniosku') } else fail(tag, 'nie utworzono wniosku')
    } else fail(tag, 'brak przycisku „Przygotuj wniosek”')
  }
  // przełącznik regionu: otwiera okno w bieżącym języku
  await page.goto(BASE + '/'); await page.waitForTimeout(600)
  const sw = page.locator(`button:has-text("${country}")`).first()
  if (await sw.count()) { await sw.click(); await page.waitForTimeout(400); await audit('przełącznik regionu') }
  await page.close()
}
await b.close()
console.log(`Sprawdzono ${checkedScreens} ekranów, ${checkedElements} elementów interfejsu.`)
if (failures.length) { console.log(`BŁĘDY (${failures.length}):`); for (const f of Array.from(new Set(failures)).slice(0, 80)) console.log('  ' + f); process.exitCode = 1 } else console.log('OK: brak błędów')
