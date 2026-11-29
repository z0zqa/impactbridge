import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Radar, Search } from 'lucide-react'
import { Card, Input, Select } from '@/components/ui'
import { liveApi } from '@/lib/live/api'
import type { Funder, FundersResponse } from '@/lib/live/types'
import { FUNDER_TYPE_ONE } from '@/lib/live/types'
import { useStore } from '@/store/AppStore'
import { cn } from '@/lib/format'

const ORDER = ['korporacyjna', 'prywatna', 'publiczna', 'ue', 'samorzadowa', 'zagraniczna']
const ONE = FUNDER_TYPE_ONE
/** Obszary działalności z profilu → tematy katalogu (te same identyfikatory co w wyszukiwarce). */
const AREA_TO_THEME: Record<string, string> = { edukacja: 'edukacja', srodowisko: 'srodowisko', wlaczenie: 'wlaczenie', kultura: 'kultura', mlodziez: 'mlodziez', dzieci: 'dzieci', zdrowie: 'zdrowie', spolecznosc: 'lokalne', sport: 'sport', seniorzy: 'seniorzy', mobilnosc: 'mobilnosc' }
const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ł/g, 'l')
const fmtDate = (iso: string) => new Date(iso).toLocaleDateString('pl-PL', { day: 'numeric', month: 'long', year: 'numeric' })

/**
 * Katalog grantodawców: zweryfikowane źródła finansowania (fundacje korporacyjne i prywatne, instytucje publiczne,
 * UE, samorządy, współpraca międzynarodowa). Kwot i terminów nie pokazujemy – zmieniają się co edycję;
 * aktualne nabory pokazuje wyszukiwarka, a tu prowadzimy do oficjalnej strony programów.
 */
export default function Funders() {
  const { state } = useStore()
  const [data, setData] = useState<FundersResponse | null>(null)
  const [error, setError] = useState('')
  const [type, setType] = useState('')
  const [theme, setTheme] = useState('')
  const [region, setRegion] = useState('')
  const [q, setQ] = useState('')

  useEffect(() => { liveApi.funders().then(setData).catch((e) => setError((e as Error).message)) }, [])
  // domyślnie województwo z profilu (wpisy regionalne z innych województw chowamy dopiero po wyborze)
  useEffect(() => { if (state.profile?.voivodeship) setRegion(state.profile.voivodeship) }, [state.profile?.voivodeship])

  // personalizacja: najpierw grantodawcy, których tematy pokrywają się z obszarami działalności z profilu
  const mine = useMemo(() => new Set((state.profile?.areas ?? []).map((a) => AREA_TO_THEME[a]).filter(Boolean)), [state.profile?.areas])
  const fit = (f: Funder) => f.themes.filter((t) => mine.has(t)).length + (f.region && f.region === region ? 2 : 0)
  const regions = useMemo(() => [...new Set((data?.funders ?? []).map((f) => f.region).filter(Boolean) as string[])].sort((a, b) => a.localeCompare(b, 'pl')), [data])
  const list = useMemo(() => {
    if (!data) return []
    const nq = norm(q.trim())
    return data.funders
      .filter((f) => !type || f.type === type)
      .filter((f) => !theme || f.themes.includes(theme))
      .filter((f) => !region || !f.region || f.region === region)
      .filter((f) => !nq || norm(`${f.name} ${f.note ?? ''} ${f.tags.join(' ')} ${f.applicants ?? ''} ${f.themes.map((t) => data.themes[t] ?? t).join(' ')}`).includes(nq))
      .sort((a, b) => fit(b) - fit(a) || ORDER.indexOf(a.type) - ORDER.indexOf(b.type) || a.name.localeCompare(b.name, 'pl'))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, type, theme, region, q, mine])
  const count = (t: string) => (data?.funders ?? []).filter((f) => f.type === t && (!region || !f.region || f.region === region)).length

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 pt-2 md:flex-row md:items-end md:justify-between">
        <h1 className="text-[clamp(2.25rem,1.5rem+2.6vw,3.25rem)] font-normal leading-[1.05] text-navy">Grantodawcy<span className="ib-sub block">{data ? `${data.funders.length} sprawdzonych źródeł` : 'sprawdzone źródła'}</span></h1>
        <p className="max-w-md font-display text-sm leading-6 text-navy-500 md:text-right">Fundacje firm i prywatne, instytucje publiczne, UE i współpraca międzynarodowa. Aktualne nabory znajdziesz w <Link to="/finansowanie" className="text-teal-700 underline-offset-2 hover:underline">wyszukiwarce</Link>.</p>
      </div>

      <Card className="space-y-4 p-5">
        <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0" role="radiogroup" aria-label="Rodzaj grantodawcy">
          {[['', 'Wszyscy'], ...ORDER.filter((t) => data?.types[t]).map((t) => [t, data!.types[t]])].map(([v, label]) => (
            <button key={v} role="radio" aria-checked={type === v} onClick={() => setType(v)}
              className={cn('pressable inline-flex min-h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-4 font-display text-sm', type === v ? 'bg-navy text-white' : 'bg-navy-50 text-navy-600 hover:bg-navy-100/70')}>
              {label}{v && data && <span className={cn('tabular-nums', type === v ? 'text-white/60' : 'text-navy-400')}>{count(v)}</span>}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_14rem_14rem]">
          <div className="relative"><Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400" aria-hidden="true" /><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Szukaj, np. sport, wieś, OSP…" aria-label="Szukaj grantodawcy" className="pl-11" /></div>
          <Select value={theme} onChange={(e) => setTheme(e.target.value)} aria-label="Temat">
            <option value="">Każdy temat</option>
            {data && Object.entries(data.themes).sort((a, b) => a[1].localeCompare(b[1], 'pl')).map(([id, l]) => <option key={id} value={id}>{l}</option>)}
          </Select>
          <Select value={region} onChange={(e) => setRegion(e.target.value)} aria-label="Województwo">
            <option value="">Cała Polska</option>
            {regions.map((r) => <option key={r} value={r}>{r}</option>)}
          </Select>
        </div>
      </Card>

      {error && <Card className="p-6 text-center text-sm text-navy-600">Nie udało się wczytać katalogu. {error}</Card>}
      {!data && !error && <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3" aria-busy="true">{[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="skeleton h-56 rounded-[1.75rem]" />)}</div>}
      {data && mine.size > 0 && <p className="text-sm text-navy-500">Kolejność: najpierw grantodawcy wspierający obszary z Waszego profilu ({[...mine].map((t) => data.themes[t] ?? t).join(', ')}).</p>}
      {data && <p className="text-sm text-navy-500" aria-live="polite">{list.length} {list.length === 1 ? 'grantodawca' : [2, 3, 4].includes(list.length % 10) && ![12, 13, 14].includes(list.length % 100) ? 'grantodawcy' : 'grantodawców'}</p>}
      {data && list.length === 0 && <Card className="p-6 text-center text-sm text-navy-500">Brak grantodawców dla tych filtrów. Zmień temat albo wyczyść wyszukiwanie.</Card>}

      <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {data && list.map((f) => <FunderCard key={f.id} f={f} typeLabel={ONE[f.type] ?? data.types[f.type] ?? f.type} themes={data.themes} mine={mine} />)}
      </ul>

      {data && <p className="text-xs leading-relaxed text-navy-500">Każdy adres sprawdziliśmy ręcznie: stronę pobraną bezpośrednio albo – gdy strona blokuje automaty – potwierdzoną w indeksie wyszukiwarki. Kwot i terminów tu nie podajemy, bo zmieniają się co edycję; przed złożeniem wniosku zawsze czytaj aktualny regulamin u grantodawcy.</p>}
    </div>
  )
}

function FunderCard({ f, typeLabel, themes, mine }: { f: Funder; typeLabel: string; themes: Record<string, string>; mine: Set<string> }) {
  const shared = f.themes.filter((t) => mine.has(t))
  return (
    <li className="ib-card flex flex-col rounded-[1.75rem] p-2">
      <div className="ib-well flex-1 p-5">
        <div className="flex items-start justify-between gap-3">
          <p className="font-display text-xs text-navy-500">{typeLabel}{f.region ? ` · ${f.region}` : ''}</p>
          {f.tracked && <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-surface px-2.5 py-1 text-[0.6875rem] font-medium text-teal-700" title="Serwer sam sprawdza stronę programów i dodaje nabory do wyników wyszukiwania"><Radar className="h-3 w-3" aria-hidden="true" />śledzimy</span>}
        </div>
        <h2 className="mt-2 text-[1.1875rem] font-medium leading-snug tracking-[-0.02em] text-navy">{f.name}</h2>
        {shared.length > 0 && <p className="mt-2 inline-flex rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-medium text-teal-800">Pasuje do profilu: {shared.map((t) => themes[t] ?? t).join(', ')}</p>}
        {f.note && <p className="mt-2 text-sm leading-relaxed text-navy-600">{f.note}</p>}
        {f.applicants && <p className="mt-2 text-sm leading-relaxed text-navy-600"><span className="text-navy-500">Kto może: </span>{f.applicants}</p>}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {[...f.themes.slice(0, 4).map((t) => themes[t] ?? t), ...f.tags.slice(0, 2)].map((t) => <span key={t} className="rounded-full bg-surface px-2.5 py-0.5 text-xs text-navy-600">{t}</span>)}
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 pb-2 pt-3">
        <p className="text-xs text-navy-500">{f.verified ? `Sprawdzono ${fmtDate(f.verified.at)}${f.verified.how === 'indeks' ? ' (indeks wyszukiwarki)' : ''}` : ''}</p>
        <a href={f.url} target="_blank" rel="noreferrer noopener" className="pressable inline-flex min-h-10 items-center gap-1.5 rounded-full bg-navy px-4 font-display text-sm font-medium text-white hover:bg-[#12306B] dark:bg-[#2F6BFF]">Strona programów <ArrowUpRight className="h-4 w-4" aria-hidden="true" /><span className="sr-only">(otwiera się w nowej karcie)</span></a>
      </div>
    </li>
  )
}
