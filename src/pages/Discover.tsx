import { formatMoney } from '@/lib/currency/format'
import { tr } from '@/lib/edition'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Columns3, Filter, Info, RotateCcw, Search, X } from 'lucide-react'
import type { Area, OrgType, Voivodeship } from '@/types'
import { demoOpportunities, KB_OPPORTUNITIES, getOpportunity } from '@/data/opportunities'
import { BookOpen } from 'lucide-react'
import { Button, Card, EmptyState, Field, Input, Modal, PageHeader, Select, ScoreRing } from '@/components/ui'
import { DemoBanner, EligibilityBadge, InformalBadge, OpportunityStatusBadge } from '@/components/domain'
import { OpportunityCard } from '@/components/OpportunityCard'
import { LegalPathways } from '@/components/LegalPathways'
import { useStore } from '@/store/AppStore'
import { AREA_LABELS, ORG_TYPE_LABELS, VOIVODESHIPS } from '@/lib/labels'
import { daysUntil, formatDate } from '@/lib/format'

interface Filters {
  q: string
  area: Area | ''
  voivodeship: Voivodeship | ''
  amount: string
  orgType: OrgType | ''
  deadline: '' | '30' | '60' | '90'
  funder: string
  showClosed: boolean
  sort: 'score' | 'deadline' | 'amount'
}

export default function Discover() {
  const { state, matches } = useStore()
  const OPPORTUNITIES = demoOpportunities(state.demoCase)
  const p = state.profile
  const defaults: Filters = { q: '', area: '', voivodeship: '', amount: '', orgType: '', deadline: '', funder: '', showClosed: false, sort: p ? 'score' : 'deadline' }
  const [f, setF] = useState<Filters>(defaults)
  const [compare, setCompare] = useState<string[]>([])
  const [showCompare, setShowCompare] = useState(false)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const set = <K extends keyof Filters>(k: K, v: Filters[K]) => setF((x) => ({ ...x, [k]: v }))

  const applyProfile = () => {
    if (!p) return
    setF((x) => ({ ...x, voivodeship: p.voivodeship, orgType: p.orgType, amount: p.fundingNeeded ? String(p.fundingNeeded) : '' }))
  }

  const list = useMemo(() => {
    const q = f.q.trim().toLowerCase()
    const amount = Number(f.amount)
    let r = OPPORTUNITIES.filter((o) => {
      if (!f.showClosed && o.status === 'zamkniety') return false
      if (q && !`${o.name} ${o.funder} ${o.shortDescription} ${o.priorities.join(' ')}`.toLowerCase().includes(q)) return false
      if (f.area && !o.areas.includes(f.area)) return false
      if (f.voivodeship && o.geography.scope !== tr('cała Polska', 'all of Poland') && !o.geography.voivodeships?.includes(f.voivodeship)) return false
      if (f.amount && amount > 0 && (amount < o.minGrant || amount > o.maxGrant)) return false
      if (f.orgType && (o.eligibleApplicants.find((e) => e.type === f.orgType)?.mode ?? 'not_eligible') === 'not_eligible') return false
      if (f.deadline) { const d = daysUntil(o.deadline); if (d < 0 || d > Number(f.deadline)) return false }
      if (f.funder && o.funder !== f.funder) return false
      return true
    })
    r = [...r].sort((a, b) => {
      if (a.status === 'zamkniety' && b.status !== 'zamkniety') return 1
      if (b.status === 'zamkniety' && a.status !== 'zamkniety') return -1
      if (f.sort === 'score' && p) return (matches[b.id]?.score ?? 0) - (matches[a.id]?.score ?? 0)
      if (f.sort === 'amount') return b.maxGrant - a.maxGrant
      return a.deadline.localeCompare(b.deadline)
    })
    return r
  }, [f, matches, p])

  const closedHidden = !f.showClosed ? OPPORTUNITIES.filter((o) => o.status === 'zamkniety').length : 0
  const activeFilters = (['q', 'area', 'voivodeship', 'amount', 'orgType', 'deadline', 'funder'] as const).filter((k) => f[k]).length
  const toggleCompare = (id: string) => setCompare((c) => (c.includes(id) ? c.filter((x) => x !== id) : c.length >= 3 ? [...c.slice(1), id] : [...c, id]))

  const filterPanel = (
    <div className="space-y-4">
      <Field label={tr('Temat', 'Theme')}>
        <Select value={f.area} onChange={(e) => set('area', e.target.value as Area)}>
          <option value="">{tr('Wszystkie tematy', 'All themes')}</option>
          {Object.entries(AREA_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </Select>
      </Field>
      <Field label={tr('Lokalizacja (województwo)', 'Location (region)')}>
        <Select value={f.voivodeship} onChange={(e) => set('voivodeship', e.target.value as Voivodeship)}>
          <option value="">{tr('Cała Polska', 'All of Poland')}</option>
          {VOIVODESHIPS.map((v) => <option key={v} value={v}>{v}</option>)}
        </Select>
      </Field>
      <Field label={tr('Potrzebna kwota (zł)', 'Amount needed')} hint={tr('Pokaż nabory, w których ta kwota mieści się w zakresie dotacji.', 'Show calls where this amount fits the grant range.')}>
        <Input type="number" min={0} value={f.amount} onChange={(e) => set('amount', e.target.value)} placeholder={tr('np. 35000', 'e.g. 35000')} />
      </Field>
      <Field label={tr('Status prawny wnioskodawcy', 'Applicant’s legal status')} hint={tr('Pokazuje nabory dostępne samodzielnie lub z partnerem.', 'Shows calls available directly or with a partner.')}>
        <Select value={f.orgType} onChange={(e) => set('orgType', e.target.value as OrgType)}>
          <option value="">{tr('Dowolny', 'Any')}</option>
          {Object.entries(ORG_TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </Select>
      </Field>
      <Field label={tr('Termin składania', 'Submission deadline')}>
        <Select value={f.deadline} onChange={(e) => set('deadline', e.target.value as Filters['deadline'])}>
          <option value="">{tr('Dowolny', 'Any')}</option>
          <option value="30">{tr('W ciągu 30 dni', 'Within 30 days')}</option>
          <option value="60">{tr('W ciągu 60 dni', 'Within 60 days')}</option>
          <option value="90">{tr('W ciągu 90 dni', 'Within 90 days')}</option>
        </Select>
      </Field>
      <Field label={tr('Grantodawca', 'Funder')}>
        <Select value={f.funder} onChange={(e) => set('funder', e.target.value)}>
          <option value="">{tr('Wszyscy', 'All')}</option>
          {Array.from(new Set(OPPORTUNITIES.map((o) => o.funder))).sort().map((x) => <option key={x} value={x}>{x}</option>)}
        </Select>
      </Field>
      <label className="flex cursor-pointer items-center gap-2 text-sm text-navy-600">
        <input type="checkbox" checked={f.showClosed} onChange={(e) => set('showClosed', e.target.checked)} className="h-4 w-4 accent-teal-600" />
        {tr('Pokaż zamknięte nabory', 'Show closed calls')}
      </label>
      <div className="flex flex-col gap-2 pt-1">
        {p && <Button variant="soft" size="sm" onClick={applyProfile}>{tr('Ustaw filtry według profilu', 'Set filters from profile')}</Button>}
        <Button variant="ghost" size="sm" onClick={() => setF(defaults)} disabled={activeFilters === 0 && !f.showClosed}><RotateCcw className="h-3.5 w-3.5" />{tr(' Wyczyść filtry', ' Clear filters')}</Button>
      </div>
    </div>
  )

  return (
    <div>
      <PageHeader
        title={tr('Przykładowe nabory', 'Sample calls')}
        description={tr('Fikcyjne nabory przykładowego projektu – służą wyłącznie do wypróbowania aplikacji. Nie są to prawdziwe możliwości finansowania.', 'Fictional calls of the sample project – only for trying out the app. They are not real funding opportunities.')}
        eyebrow={<DemoBanner />}
      />

      {!p && (
        <Card className="mb-5 flex flex-col gap-3 border-amber-200 bg-amber-50/60 p-4 sm:flex-row sm:items-center">
          <Info className="h-5 w-5 shrink-0 text-amber-700" />
          <p className="flex-1 text-sm text-amber-900">{tr('Nie masz jeszcze profilu – widzisz listę naborów bez dopasowania. Wypełnij profil, aby zobaczyć dopasowanie do projektu i warunki formalne.', 'You don’t have a profile yet – you see calls without matching. Fill in your profile to see project fit and formal conditions.')}</p>
          <Link to="/profil"><Button size="sm">{tr('Uzupełnij profil', 'Complete profile')}</Button></Link>
        </Card>
      )}

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-300" />
          <Input value={f.q} onChange={(e) => set('q', e.target.value)} placeholder={tr('Szukaj po nazwie, grantodawcy lub priorytecie…', 'Search by name, funder or priority…')} className="pl-9" aria-label={tr('Szukaj naborów', 'Search calls')} />
        </div>
        <div className="flex gap-2">
          <Select value={f.sort} onChange={(e) => set('sort', e.target.value as Filters['sort'])} className="w-auto min-w-[190px]" aria-label={tr('Sortowanie', 'Sorting')}>
            {p && <option value="score">{tr('Sortuj: dopasowanie do projektu', 'Sort: project fit')}</option>}
            <option value="deadline">{tr('Sortuj: najbliższy termin', 'Sort: nearest deadline')}</option>
            <option value="amount">{tr('Sortuj: najwyższa kwota', 'Sort: highest amount')}</option>
          </Select>
          <Button variant="outline" className="lg:hidden" onClick={() => setFiltersOpen(true)}><Filter className="h-4 w-4" />{tr(' Filtry', ' Filters')}{activeFilters ? ` (${activeFilters})` : ''}</Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[250px_1fr]">
        <Card className="hidden h-fit p-4 lg:sticky lg:top-6 lg:block">
          <p className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-navy"><Filter className="h-4 w-4" />{tr(' Filtry', ' Filters')}</p>
          {filterPanel}
        </Card>

        <div className="space-y-4">
          <p className="text-sm text-navy-500">
            {list.length} {tr(list.length === 1 ? 'nabór' : list.length < 5 ? 'nabory' : 'naborów', list.length === 1 ? 'call' : 'calls')}
            {closedHidden > 0 && <> · {closedHidden} {tr('zamknięty ukryty', 'closed hidden')} (<button className="text-teal-700 underline" onClick={() => set('showClosed', true)}>{tr('pokaż', 'show')}</button>)</>}
          </p>
          {list.length === 0 ? (
            <EmptyState icon={<Search className="h-5 w-5" />} title={tr('Brak naborów dla wybranych filtrów', 'No calls for the selected filters')} text={tr('Zmień lub wyczyść filtry. Pamiętaj, że w wersji demo baza zawiera tylko kilka fikcyjnych naborów.', 'Change or clear the filters. Remember that the demo contains only a few fictional calls.')} action={<Button variant="outline" size="sm" onClick={() => setF(defaults)}>{tr('Wyczyść filtry', 'Clear filters')}</Button>} />
          ) : (
            list.map((o) => (
              <OpportunityCard key={o.id} o={o} m={matches[o.id]} compareSelected={compare.includes(o.id)} onToggleCompare={() => toggleCompare(o.id)} isInformal={p?.orgType === 'grupa_nieformalna'} />
            ))
          )}
          <Card className="p-5">
            <p className="flex items-center gap-2 font-semibold text-navy"><BookOpen className="h-5 w-5 text-teal-600" />{tr(' Programy opisane w bazie wiedzy', ' Programmes described in the knowledge base')}</p>
            <p className="mt-1 text-sm text-navy-500">{tr('Rekordy zbudowane z dokumentów źródłowych (nie fikcyjne). Brakujące dane są oznaczone „do weryfikacji” – to nie są ogłoszenia naborów.', 'Records built from source documents (not fictional). Missing data is marked “to verify” – these are not call announcements.')}</p>
            <ul className="mt-3 divide-y divide-navy-100">
              {KB_OPPORTUNITIES.filter((o) => f.showClosed || o.status !== 'zamkniety').map((o) => (
                <li key={o.id} className="flex flex-col gap-1 py-2.5 sm:flex-row sm:items-center sm:justify-between">
                  <Link to={`/finansowanie/${o.id}`} className="text-sm font-medium text-navy hover:text-teal-700">{o.name}</Link>
                  <span className="flex shrink-0 items-center gap-2">{matches[o.id] && <EligibilityBadge value={matches[o.id].eligibility} />}{o.status === 'zamkniety' && <span className="text-xs text-navy-400">{tr('zakończony', 'ended')}</span>}</span>
                </li>
              ))}
            </ul>
          </Card>
          {p && <LegalPathways profile={p} compact />}
        </div>
      </div>

      {compare.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 glass border-t border-navy-100/70 pb-[env(safe-area-inset-bottom)] lg:left-64">
          <div className="mx-auto flex max-w-[1200px] items-center gap-3 px-4 py-3 sm:px-6 lg:px-10">
            <Columns3 className="h-5 w-5 text-teal-600" />
            <span className="flex-1 text-sm text-navy">{tr('Wybrano do porównania: ', 'Selected for comparison: ')}<b>{compare.length}</b> / 3</span>
            <Button variant="ghost" size="sm" onClick={() => setCompare([])}><X className="h-4 w-4" />{tr(' Wyczyść', ' Clear')}</Button>
            <Button size="sm" onClick={() => setShowCompare(true)} disabled={compare.length < 2}>{tr('Porównaj', 'Compare')}</Button>
          </div>
        </div>
      )}
      {compare.length > 0 && <div className="h-16" />}

      <Modal open={filtersOpen} onClose={() => setFiltersOpen(false)} title={tr('Filtry', 'Filters')} footer={<Button onClick={() => setFiltersOpen(false)}>{tr('Pokaż wyniki (', 'Show results (')}{list.length})</Button>}>
        {filterPanel}
      </Modal>

      <CompareModal ids={compare} open={showCompare} onClose={() => setShowCompare(false)} />
    </div>
  )
}

function CompareModal({ ids, open, onClose }: { ids: string[]; open: boolean; onClose: () => void }) {
  const { matches } = useStore()
  const ops = ids.map(getOpportunity).filter(Boolean) as NonNullable<ReturnType<typeof getOpportunity>>[]
  const rows: [string, (o: (typeof ops)[number]) => React.ReactNode][] = [
    [tr('Status', 'Status'), (o) => <OpportunityStatusBadge status={o.status} />],
    [tr('Dopasowanie do projektu', 'Project fit'), (o) => (matches[o.id] ? <ScoreRing value={matches[o.id].score} size={44} /> : '—')],
    [tr('Wymogi formalne', 'Formal requirements'), (o) => (matches[o.id] ? <EligibilityBadge value={matches[o.id].eligibility} /> : '—')],
    [tr('Grupa nieformalna', 'Informal group'), (o) => (matches[o.id] ? <InformalBadge mode={matches[o.id].informalGroup.mode} /> : '—')],
    [tr('Kwota dotacji', 'Grant amount'), (o) => `${formatMoney(o.minGrant, o.currency ?? 'PLN')} – ${formatMoney(o.maxGrant, o.currency ?? 'PLN')}`],
    [tr('Termin', 'Deadline'), (o) => formatDate(o.deadline)],
    [tr('Wkład własny', 'Co-funding'), (o) => (o.ownContribution.required ? tr(`min. ${o.ownContribution.minPercent}%${o.ownContribution.allowNonFinancial ? ' (może być niefinansowy)' : ' (tylko finansowy)'}`, `min. ${o.ownContribution.minPercent}%${o.ownContribution.allowNonFinancial ? ' (may be in-kind)' : ' (financial only)'}`) : tr('Nie wymagany', 'Not required'))],
    [tr('Czas realizacji', 'Duration'), (o) => `${o.minDurationMonths}–${o.maxDurationMonths} mies.`],
    [tr('Obszar', 'Area'), (o) => (o.geography.scope === tr('cała Polska', 'all of Poland') ? tr('Cała Polska', 'All of Poland') : o.geography.voivodeships!.join(', '))],
    [tr('Obowiązkowe załączniki', 'Mandatory attachments'), (o) => o.requiredDocuments.filter((d) => d.mandatory).length],
    [tr('Niespełnione wymogi', 'Unmet requirements'), (o) => {
      const fails = matches[o.id]?.checks.filter((c) => c.status === 'niespelnione' && c.mandatory) ?? []
      return fails.length ? <ul className="list-disc pl-4 text-red-700">{fails.map((c) => <li key={c.id}>{c.label}</li>)}</ul> : <span className="text-teal-700">{tr('Brak', 'None')}</span>
    }],
  ]
  return (
    <Modal open={open} onClose={onClose} title={tr('Porównanie naborów', 'Call comparison')} wide footer={<Button variant="outline" onClick={onClose}>{tr('Zamknij', 'Close')}</Button>}>
      <DemoBanner compact className="mb-3" />
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead>
            <tr>
              <th className="w-44 py-2 pr-3" />
              {ops.map((o) => (
                <th key={o.id} className="px-3 py-2 align-bottom font-semibold text-navy">
                  <Link to={`/finansowanie/${o.id}`} className="hover:text-teal-700" onClick={onClose}>{o.name}</Link>
                  <p className="text-xs font-normal text-navy-400">{o.funder}</p>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-navy-100">
            {rows.map(([label, render]) => (
              <tr key={label}>
                <td className="py-2.5 pr-3 text-xs font-medium uppercase tracking-wide text-navy-400">{label}</td>
                {ops.map((o) => <td key={o.id} className="px-3 py-2.5 align-top text-navy-700">{render(o)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Modal>
  )
}
