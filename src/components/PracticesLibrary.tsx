import { tr } from '@/lib/edition'
import { useState } from 'react'
import { BookOpen, CheckCircle2 } from 'lucide-react'
import { BEST_PRACTICES, PRACTICE_SOURCES, type PracticeSource } from '@/data/bestPractices'
import { SECTIONS } from '@/data/sections'
import { Badge, Card } from './ui'
import { EvidenceQuotes } from '@/components/EvidenceQuotes'
import { PatternBox } from '@/components/PatternBox'
import { cn } from '@/lib/format'

/** Przeglądarka bazy dobrych praktyk z podaniem źródeł. */
export function PracticesLibrary() {
  const [source, setSource] = useState<PracticeSource['id'] | 'all' | 'wnioski'>('all')
  const visible = BEST_PRACTICES.filter((p) => source === 'all' || p.refs.some((r) => (source === 'wnioski' ? r.source.startsWith('w-') : r.source === source)))
  const groups = [
    { id: 'general', title: tr('Cały wniosek i proces składania', 'Whole application and submission process') },
    ...SECTIONS.map((s) => ({ id: s.id, title: `${s.number}. ${s.title}` })),
  ]
    .map((g) => ({ ...g, items: visible.filter((p) => p.sections[0] === g.id) }))
    .filter((g) => g.items.length)

  return (
    <Card className="p-5">
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div>
          <p className="flex items-center gap-2 font-semibold text-navy"><BookOpen className="h-5 w-5 text-teal-600" />{tr(' Baza dobrych praktyk', ' Good practice library')}</p>
          <p className="mt-1 max-w-2xl text-sm text-navy-500">
            {BEST_PRACTICES.length} {tr('wskazówek z publicznych poradników, przepisów, uzasadnień ocen eksperckich i dofinansowanych wniosków (szkielety odpowiedzi). Cytaty z ocen pokazują, co komisja doceniła (zielone) lub za co obniżyła ocenę albo dała wskazówkę na przyszłość (żółte). Asystent wykorzystuje je w propozycjach odpowiedzi, przy sprawdzaniu wymagań i w kontroli jakości. To ogólne zasady – wymogi konkretnego naboru zawsze określa jego regulamin.', 'tips from public guides, regulations, expert assessment comments and funded applications (answer outlines). Quotes from assessments show what panels praised (green) or why they lowered a score or gave advice (yellow). The assistant uses them in suggested answers, requirement checks and the quality check. These are general principles – a specific call’s rules always take precedence.')}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <FilterChip active={source === 'all'} onClick={() => setSource('all')}>{tr('Wszystkie', 'All')}</FilterChip>
          {Object.values(PRACTICE_SOURCES).filter((s) => !s.id.startsWith('w-')).map((s) => (
            <FilterChip key={s.id} active={source === s.id} onClick={() => setSource(s.id)}>{s.short}</FilterChip>
          ))}
          <FilterChip active={source === 'wnioski'} onClick={() => setSource('wnioski')}>{tr('Wzorce z przykładów wniosków', 'Patterns from application examples')}</FilterChip>
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        {groups.map((g) => (
          <div key={g.id}>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-navy-400">{g.title}</p>
            <ul className="space-y-2">
              {g.items.map((p) => (
                <li key={p.id} className="rounded-xl border border-navy-100 bg-canvas/60 p-3">
                  <p className="flex flex-wrap items-center gap-1.5 text-sm font-medium text-navy">
                    {p.title}
                    {p.automated && <Badge tone="mint" icon={<CheckCircle2 className="h-3 w-3" />}>{tr('sprawdzane automatycznie', 'checked automatically')}</Badge>}
                  </p>
                  <p className="mt-1 text-sm text-navy-600">{p.text}</p>
                  <EvidenceQuotes items={p.evidence} />
                  <PatternBox pattern={p.pattern} />
                  <p className="mt-1.5 text-xs text-navy-400">{tr('Źródło', 'Source')}: {p.refs.map((r) => `${PRACTICE_SOURCES[r.source].short}, ${r.pages}`).join('; ')}</p>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="mt-5 border-t border-navy-100 pt-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-navy-400">{tr('Źródła', 'Sources')}</p>
        <ul className="mt-1.5 space-y-1 text-xs text-navy-500">
          {Object.values(PRACTICE_SOURCES).map((s) => <li key={s.id}><b className="text-navy-600">{s.short}</b> – {s.title} ({s.publisher})</li>)}
        </ul>
      </div>
    </Card>
  )
}

function FilterChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} aria-pressed={active} className={cn('rounded-full border px-2.5 py-1 text-xs transition-colors', active ? 'border-teal-500 bg-teal-50 text-teal-800' : 'border-navy-100 bg-surface text-navy-600 hover:border-navy-200')}>
      {children}
    </button>
  )
}
