import { countryName, currentCountry, isEU, locale, tr } from '@/lib/edition'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Radar, Search } from 'lucide-react'
import { Card, Input, Select } from '@/components/ui'
import { liveApi } from '@/lib/live/api'
import type { Funder, FundersResponse } from '@/lib/live/types'
import { FUNDER_TYPE_ONE } from '@/lib/live/types'
import { useStore } from '@/store/AppStore'
import { cn } from '@/lib/format'
import { rankFunders, themesForAreas } from '@/lib/live/personalize'

const ORDER = ['korporacyjna', 'prywatna', 'publiczna', 'ue', 'samorzadowa', 'zagraniczna']
const ONE = FUNDER_TYPE_ONE
const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ł/g, 'l')
const fmtDate = (iso: string) => new Date(iso).toLocaleDateString(locale(), { day: 'numeric', month: 'long', year: 'numeric' })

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
  const mine = useMemo(() => themesForAreas(state.profile?.areas), [state.profile?.areas])
  const regions = useMemo(() => [...new Set((data?.funders ?? []).map((f) => f.region).filter(Boolean) as string[])].sort((a, b) => a.localeCompare(b, 'pl')), [data])
  const list = useMemo(() => {
    if (!data) return []
    const nq = norm(q.trim())
    return rankFunders(data.funders
      .filter((f) => !type || f.type === type)
      .filter((f) => !theme || f.themes.includes(theme))
      .filter((f) => !nq || norm(`${f.name} ${f.note ?? ''} ${f.tags.join(' ')} ${f.applicants ?? ''} ${f.themes.map((t) => data.themes[t] ?? t).join(' ')}`).includes(nq)), mine, region)
  }, [data, type, theme, region, q, mine])
  const count = (t: string) => (data?.funders ?? []).filter((f) => f.type === t && (!region || !f.region || f.region === region)).length

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 pt-2 md:flex-row md:items-end md:justify-between">
        <h1 className="text-[clamp(2.25rem,1.5rem+2.6vw,3.25rem)] font-normal leading-[1.05] text-navy">{tr('Grantodawcy', 'Funders')}<span className="ib-sub block">{data ? tr(`${data.funders.length} sprawdzonych źródeł`, `${data.funders.length} sources`) : tr('sprawdzone źródła', 'verified sources')}</span></h1>
        <p className="max-w-md font-display text-sm leading-6 text-navy-500 md:text-right">{isEU() ? tr(`Źródła krajowe (${countryName(currentCountry())}) i programy UE: agencje Erasmus+ i EKS, fundusze publiczne, fundacje.`, `National sources (${countryName(currentCountry())}) and EU programmes: Erasmus+ and ESC agencies, public funds and foundations.`) : tr('Fundacje firm i prywatne, instytucje publiczne, UE i współpraca międzynarodowa.', 'Corporate and private foundations, public institutions, the EU and international cooperation.')} {tr('Aktualne nabory znajdziesz w', 'Find current calls in the')} <Link to="/finansowanie" className="text-teal-700 underline-offset-2 hover:underline">{tr('wyszukiwarce', 'search')}</Link>.</p>
      </div>

      <Card className="space-y-4 p-5">
        <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0" role="radiogroup" aria-label={tr('Rodzaj grantodawcy', 'Funder type')}>
          {[['', tr('Wszyscy', 'All')], ...ORDER.filter((t) => data?.types[t] && (!isEU() || data.funders.some((f) => f.type === t))).map((t) => [t, data!.types[t]])].map(([v, label]) => (
            <button key={v} role="radio" aria-checked={type === v} onClick={() => setType(v)}
              className={cn('pressable inline-flex min-h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-4 font-display text-sm', type === v ? 'bg-navy text-white' : 'bg-navy-50 text-navy-600 hover:bg-navy-100/70')}>
              {label}{v && data && <span className={cn('tabular-nums', type === v ? 'text-white/60' : 'text-navy-400')}>{count(v)}</span>}
            </button>
          ))}
        </div>
        <div className={cn('grid grid-cols-1 gap-3', isEU() ? 'md:grid-cols-[minmax(0,1fr)_14rem]' : 'md:grid-cols-[minmax(0,1fr)_14rem_14rem]')}>
          <div className="relative"><Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400" aria-hidden="true" /><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr('Szukaj, np. sport, wieś, OSP…', 'Search, e.g. sport, rural, youth…')} aria-label={tr('Szukaj grantodawcy', 'Search funders')} className="pl-11" /></div>
          <Select value={theme} onChange={(e) => setTheme(e.target.value)} aria-label={tr('Temat', 'Theme')}>
            <option value="">{tr('Każdy temat', 'Any theme')}</option>
            {data && Object.entries(data.themes).sort((a, b) => a[1].localeCompare(b[1], 'pl')).map(([id, l]) => <option key={id} value={id}>{l}</option>)}
          </Select>
          {!isEU() && <Select value={region} onChange={(e) => setRegion(e.target.value)} aria-label={tr('Województwo', 'Region')}>
            <option value="">{tr('Cała Polska', 'All of Poland')}</option>
            {regions.map((r) => <option key={r} value={r}>{r}</option>)}
          </Select>}
        </div>
      </Card>

      {error && <Card className="p-6 text-center text-sm text-navy-600">{tr('Nie udało się wczytać katalogu.', 'Could not load the directory.')} {error}</Card>}
      {!data && !error && <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3" aria-busy="true">{[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="skeleton h-56 rounded-[1.75rem]" />)}</div>}
      {data && mine.size > 0 && <p className="text-sm text-navy-500">{tr('Kolejność: najpierw grantodawcy wspierający obszary z Waszego profilu', 'Order: funders supporting the areas in your profile come first')} ({[...mine].map((t) => data.themes[t] ?? t).join(', ')}).</p>}
      {data && <p className="text-sm text-navy-500" aria-live="polite">{list.length} {tr(list.length === 1 ? 'grantodawca' : [2, 3, 4].includes(list.length % 10) && ![12, 13, 14].includes(list.length % 100) ? 'grantodawcy' : 'grantodawców', list.length === 1 ? 'funder' : 'funders')}</p>}
      {data && list.length === 0 && <Card className="p-6 text-center text-sm text-navy-500">{tr('Brak grantodawców dla tych filtrów. Zmień temat albo wyczyść wyszukiwanie.', 'No funders for these filters. Change the theme or clear the search.')}</Card>}

      <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {data && list.map((f) => <FunderCard key={f.id} f={f} typeLabel={ONE[f.type] ?? data.types[f.type] ?? f.type} themes={data.themes} mine={mine} />)}
      </ul>

      {data && <p className="text-xs leading-relaxed text-navy-500">{isEU() ? tr('Katalog krajowy obejmuje znane instytucje publiczne, narodowe agencje programów UE i duże fundacje; adresy przed publicznym uruchomieniem zostaną sprawdzone automatycznie. Kwot i terminów tu nie podajemy – przed złożeniem wniosku zawsze czytaj aktualny regulamin u grantodawcy.', 'The national directory lists well-known public bodies, national agencies of EU programmes and major foundations. Entries marked “check on site” have not yet been verified automatically. We don’t list amounts or deadlines here – they change every round; always read the current rules on the funder’s website before applying.') : tr('Każdy adres sprawdziliśmy ręcznie: stronę pobraną bezpośrednio albo – gdy strona blokuje automaty – potwierdzoną w indeksie wyszukiwarki. Kwot i terminów tu nie podajemy, bo zmieniają się co edycję; przed złożeniem wniosku zawsze czytaj aktualny regulamin u grantodawcy.', 'We checked every address manually: the page was fetched directly or – when it blocks automated access – confirmed in a search engine index. We don’t list amounts or deadlines here because they change every round; always read the current rules on the funder’s website before applying.')}</p>}
    </div>
  )
}

function FunderCard({ f, typeLabel, themes, mine }: { f: Funder; typeLabel: string; themes: Record<string, string>; mine: Set<string> }) {
  const shared = f.themes.filter((t) => mine.has(t))
  return (
    <li className="ib-card flex flex-col rounded-[1.75rem] p-2">
      <div className="ib-well flex-1 p-5">
        <div className="flex items-start justify-between gap-3">
          <p className="font-display text-xs text-navy-500">{typeLabel}{f.region ? ` · ${f.region}` : ''}{f.country && f.country !== 'PL' && f.country !== 'EU' ? ` · ${countryName(f.country)}` : f.country === 'EU' && isEU() ? ' · EU' : ''}</p>
          {f.tracked && <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-surface px-2.5 py-1 text-[0.6875rem] font-medium text-teal-700" title={tr('Serwer sam sprawdza stronę programów i dodaje nabory do wyników wyszukiwania', 'The server checks the programmes page itself and adds calls to search results')}><Radar className="h-3 w-3" aria-hidden="true" />{tr('śledzimy', 'tracked')}</span>}
        </div>
        <h2 className="mt-2 text-[1.1875rem] font-medium leading-snug tracking-[-0.02em] text-navy">{f.name}</h2>
        {shared.length > 0 && <p className="mt-2 inline-flex rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-medium text-teal-800">{tr('Pasuje do profilu: ', 'Matches your profile: ')}{shared.map((t) => themes[t] ?? t).join(', ')}</p>}
        {f.note && <p className="mt-2 text-sm leading-relaxed text-navy-600">{f.note}</p>}
        {f.applicants && <p className="mt-2 text-sm leading-relaxed text-navy-600"><span className="text-navy-500">{tr('Kto może: ', 'Who can apply: ')}</span>{f.applicants}</p>}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {[...f.themes.slice(0, 4).map((t) => themes[t] ?? t), ...f.tags.slice(0, 2)].map((t) => <span key={t} className="rounded-full bg-surface px-2.5 py-0.5 text-xs text-navy-600">{t}</span>)}
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 pb-2 pt-3">
        <p className="text-xs text-navy-500">{f.verified ? `${tr('Sprawdzono', 'Checked')} ${fmtDate(f.verified.at)}${f.verified.how === 'indeks' ? tr(' (indeks wyszukiwarki)', ' (search index)') : ''}` : tr('Sprawdź na stronie', 'Check on site')}</p>
        <a href={f.url} target="_blank" rel="noreferrer noopener" className="pressable inline-flex min-h-10 items-center gap-1.5 rounded-full bg-navy px-4 font-display text-sm font-medium text-white hover:bg-[#12306B] dark:bg-[#2F6BFF]">{tr('Strona programów ', 'Programmes page ')}<ArrowUpRight className="h-4 w-4" aria-hidden="true" /><span className="sr-only">{tr('(otwiera się w nowej karcie)', '(opens in a new tab)')}</span></a>
      </div>
    </li>
  )
}
