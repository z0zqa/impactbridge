import { useMemo, useState } from 'react'
import { Check, Globe2, Search } from 'lucide-react'
import { Logo } from '@/components/layout/AppLayout'
import { Button, Modal } from '@/components/ui'
import { cn } from '@/lib/format'
import { currentCountry, currentLang, defaultLangFor, EU_COUNTRIES, flag, saveRegion, type Lang } from '@/lib/edition'

/**
 * WYBÓR REGIONU
 *  - RegionGate: pierwszy ekran („Skąd jest Wasza organizacja?”) – kraj UE decyduje, gdzie szukamy finansowania,
 *  - RegionSwitcher: przełącznik w nagłówku / menu (kraj i język) do zmiany w dowolnym momencie.
 * Zmiana regionu przeładowuje aplikację – wszystkie etykiety, waluta i źródła liczą się od nowa. Dane na urządzeniu zostają.
 */

const T = {
  pl: {
    q: 'Skąd jest Wasza organizacja?', lead: 'Na tej podstawie pokażemy finansowanie z Waszego kraju i programy Unii Europejskiej. Możesz to zmienić w każdej chwili.',
    search: 'Szukaj kraju', lang: 'Język interfejsu', go: 'Dalej', pl: 'Pełna edycja polska: NIW-CRSO, samorządy, fundacje, Erasmus+ i programy UE.',
    other: (n: string) => `${n}: krajowe agencje Erasmus+ i EKS, fundusze publiczne i fundacje oraz programy UE (Funding & Tenders).`, only: 'Obsługujemy organizacje z 27 państw Unii Europejskiej.',
  },
  en: {
    q: 'Where is your organisation based?', lead: 'We will show funding from your country together with European Union programmes. You can change this at any time.',
    search: 'Search for a country', lang: 'Interface language', go: 'Continue', pl: 'Full Polish edition: NIW-CRSO, local government, foundations, Erasmus+ and EU programmes.',
    other: (n: string) => `${n}: Erasmus+ and ESC national agencies, public funds, foundations and EU programmes (Funding & Tenders).`, only: 'We support organisations from the 27 European Union member states.',
  },
}

const name = (code: string, lang: Lang) => { const r = EU_COUNTRIES.find(([c]) => c === code); return r ? (lang === 'en' ? r[1] : r[2]) : code }
const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ł/g, 'l')

function useRegionDraft(initialCountry: string | null) {
  const [country, setCountry] = useState<string | null>(initialCountry)
  const [lang, setLang] = useState<Lang>(currentLang())
  const [langTouched, setLangTouched] = useState(false)
  // język podąża za krajem, dopóki użytkownik sam go nie zmieni
  const pick = (c: string) => { setCountry(c); if (!langTouched) setLang(defaultLangFor(c)) }
  const chooseLang = (l: Lang) => { setLang(l); setLangTouched(true) }
  return { country, lang, pick, chooseLang }
}

function CountryGrid({ value, lang, onPick }: { value: string | null; lang: Lang; onPick: (c: string) => void }) {
  const [q, setQ] = useState('')
  const list = useMemo(() => {
    const nq = norm(q.trim())
    return EU_COUNTRIES.filter(([c, en, pl]) => !nq || norm(`${c} ${en} ${pl}`).includes(nq))
      .sort((a, b) => (a[0] === 'PL' ? -1 : b[0] === 'PL' ? 1 : name(a[0], lang).localeCompare(name(b[0], lang), lang)))
  }, [q, lang])
  return (
    <div>
      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400" aria-hidden="true" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={T[lang].search} aria-label={T[lang].search}
          className="h-12 w-full rounded-full border border-navy-100 bg-surface pl-11 pr-4 text-[0.9375rem] text-navy outline-none focus:border-teal-500" />
      </div>
      <ul role="radiogroup" aria-label={T[lang].q} className="mt-4 grid max-h-[22rem] grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3">
        {list.map(([c]) => (
          <li key={c}>
            <button type="button" role="radio" aria-checked={value === c} onClick={() => onPick(c)}
              className={cn('pressable flex w-full items-center gap-2.5 rounded-full border px-3.5 py-2.5 text-left text-sm', value === c ? 'border-navy bg-navy text-white' : 'border-navy-100 bg-surface text-navy hover:border-navy-300')}>
              <span className="text-lg leading-none" aria-hidden="true">{flag(c)}</span>
              <span className="min-w-0 flex-1 truncate">{name(c, lang)}</span>
              {value === c && <Check className="h-4 w-4 shrink-0" aria-hidden="true" />}
            </button>
          </li>
        ))}
        {!list.length && <li className="col-span-full px-2 py-4 text-sm text-navy-500">{T[lang].only}</li>}
      </ul>
    </div>
  )
}

function LangToggle({ lang, onChange }: { lang: Lang; onChange: (l: Lang) => void }) {
  return (
    <div className="flex items-center gap-3">
      <span className="text-sm text-navy-500">{T[lang].lang}</span>
      <div className="flex rounded-full bg-navy-50 p-1" role="radiogroup" aria-label={T[lang].lang}>
        {(['en', 'pl'] as Lang[]).map((l) => (
          <button key={l} type="button" role="radio" aria-checked={lang === l} onClick={() => onChange(l)}
            className={cn('pressable rounded-full px-3.5 py-1.5 font-display text-sm font-medium', lang === l ? 'bg-surface text-navy shadow-sm' : 'text-navy-500')}>{l === 'en' ? 'English' : 'Polski'}</button>
        ))}
      </div>
    </div>
  )
}

const apply = (country: string, lang: Lang) => { saveRegion({ country, lang }); location.reload() }

/** Pierwszy ekran: wybór kraju (tylko państwa UE) i języka. */
export function RegionGate() {
  const d = useRegionDraft(null)
  const t = T[d.lang]
  return (
    <div className="min-h-screen bg-[linear-gradient(180deg,#DCE7FB_0%,#EEF3FD_30%,#F7F9FD_100%)] px-4 py-8 text-[#0A1F44] dark:bg-none sm:py-14">
      <div className="mx-auto max-w-[44rem]">
        <div className="flex items-center justify-between gap-4"><Logo className="h-11" /><LangToggle lang={d.lang} onChange={d.chooseLang} /></div>
        <div className="mt-10 rounded-[2rem] bg-surface p-6 shadow-[0_30px_60px_-30px_rgb(10_31_68/0.25)] sm:p-9">
          <p className="flex items-center gap-2 font-display text-sm text-navy-500"><Globe2 className="h-4 w-4" aria-hidden="true" />ImpactBridge · EU</p>
          <h1 className="mt-3 text-[clamp(1.9rem,1.4rem+1.8vw,2.6rem)] font-normal leading-[1.1] tracking-[-0.03em] text-navy">{t.q}</h1>
          <p className="mt-3 max-w-[34rem] text-[0.9375rem] leading-relaxed text-navy-500">{t.lead}</p>
          <div className="mt-6"><CountryGrid value={d.country} lang={d.lang} onPick={d.pick} /></div>
          <p className="mt-5 min-h-[2.5rem] text-sm leading-relaxed text-navy-600" aria-live="polite">{d.country ? (d.country === 'PL' ? t.pl : t.other(name(d.country, d.lang))) : t.only}</p>
          <div className="mt-4 flex justify-end">
            <Button disabled={!d.country} onClick={() => d.country && apply(d.country, d.lang)}>{t.go}</Button>
          </div>
        </div>
      </div>
    </div>
  )
}

/** Przełącznik w nagłówku / menu: pokazuje kraj i język, otwiera okno zmiany. */
export function RegionSwitcher({ tone = 'dark', className }: { tone?: 'dark' | 'light'; className?: string }) {
  const [open, setOpen] = useState(false)
  const c = currentCountry()
  const d = useRegionDraft(c)
  const t = T[d.lang]
  const changed = d.country !== c || d.lang !== currentLang()
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label={`${T[currentLang()].q} ${name(c, currentLang())}, ${currentLang().toUpperCase()}`}
        className={cn('pressable inline-flex h-9 items-center gap-1.5 rounded-full px-3 font-display text-[0.8125rem] font-medium', tone === 'dark' ? 'bg-surface/10 text-white/85 hover:bg-surface/15' : 'border border-navy-100 bg-surface/70 text-navy hover:bg-surface', className)}>
        <span className="text-base leading-none" aria-hidden="true">{flag(c)}</span>{c}<span className="opacity-50">·</span>{currentLang().toUpperCase()}
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title={t.q}
        footer={<div className="flex w-full flex-wrap items-center justify-between gap-3"><LangToggle lang={d.lang} onChange={d.chooseLang} /><Button disabled={!d.country || !changed} onClick={() => d.country && apply(d.country, d.lang)}>{d.lang === 'en' ? 'Apply' : 'Zastosuj'}</Button></div>}>
        <p className="mb-4 text-sm leading-relaxed text-navy-500">{t.lead}</p>
        <CountryGrid value={d.country} lang={d.lang} onPick={d.pick} />
        <p className="mt-4 text-sm leading-relaxed text-navy-600" aria-live="polite">{d.country === 'PL' ? t.pl : d.country ? t.other(name(d.country, d.lang)) : ''}</p>
      </Modal>
    </>
  )
}
