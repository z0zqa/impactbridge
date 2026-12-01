import { locale } from '@/lib/edition'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, CheckCircle2, ClipboardList, FileQuestion, FileSearch, ListChecks, Upload, XCircle } from 'lucide-react'
import type { ApplicationDraft, Opportunity } from '@/types'
import { Badge, Button, Card, Select } from '@/components/ui'
import { DemoBanner } from '@/components/domain'
import { getProgramme, FUNDING_MODEL_LABELS, type ProgrammeRecord } from '@/knowledge/programmes'
import { loadManifest, locate } from '@/knowledge/search'
import type { KbConflict, SourceRef } from '@/knowledge/types'
import { FORM_MATCH_LABELS, NO_FORM_MESSAGE, type FormMatch } from '@/knowledge/formMatch'
import { APPLICATION_FORMS, FOLLOW_UP_FORMS, getForm } from '@/forms/templates'
import { SourcesPanel } from './SourcesPanel'
import { ORG_TYPE_LABELS } from '@/lib/labels'
import { cn, formatDate, formatPLN } from '@/lib/format'

export function useLocatedFacts(p: ProgrammeRecord | undefined) {
  const [refs, setRefs] = useState<(SourceRef | null)[]>([])
  useEffect(() => {
    if (!p) return
    let alive = true
    Promise.all(p.facts.map((f) => locate(f.quote[0], f.quote[1]))).then((r) => alive && setRefs(r))
    return () => { alive = false }
  }, [p])
  return refs
}

function useConflicts(p: ProgrammeRecord | undefined) {
  const [c, setC] = useState<KbConflict[]>([])
  useEffect(() => { if (p) loadManifest().then((m) => setC(m.conflicts.filter((x) => x.docs.some((d) => p.docIds.includes(d))))).catch(() => {}) }, [p])
  return c
}

const money = (n: number | null, cur: 'PLN' | 'EUR') => (n == null ? null : cur === 'PLN' ? formatPLN(n) : `${n.toLocaleString(locale())} EUR`)
const NONE = <i className="text-navy-300">brak danych w bazie wiedzy</i>

/** „Wymagania naboru” – arkusz wymogów z rekordu programu (każdy fakt ze źródłem) albo z danych demonstracyjnych. */
export function RequirementsSheet({ o, match }: { o: Opportunity; match?: FormMatch }) {
  const p = getProgramme(o.programmeId)
  const refs = useLocatedFacts(p)
  const conflicts = useConflicts(p)
  if (!p) {
    return (
      <Card className="p-5">
        <div className="flex flex-wrap items-center gap-2"><ClipboardList className="h-5 w-5 text-teal-600" /><p className="font-semibold text-navy">Wymagania naboru</p><DemoBanner compact /></div>
        <p className="mt-2 text-sm text-navy-600">To przykładowy (fikcyjny) nabór – wymagania są wymyślone i nie mają źródeł w bazie wiedzy.</p>
        <dl className="mt-3 grid gap-2 text-sm md:grid-cols-2">
          <div><dt className="text-navy-400">Kwota dotacji</dt><dd>{formatPLN(o.minGrant)} – {formatPLN(o.maxGrant)}</dd></div>
          <div><dt className="text-navy-400">Termin</dt><dd>{formatDate(o.deadline)}</dd></div>
          <div><dt className="text-navy-400">Wnioskodawcy</dt><dd>{o.eligibleApplicants.map((e) => `${ORG_TYPE_LABELS[e.type]}: ${e.mode === 'direct' ? 'samodzielnie' : e.mode === 'with_partner' ? 'z partnerem' : 'nie'}`).join(' · ')}</dd></div>
          <div><dt className="text-navy-400">Wkład własny</dt><dd>{o.ownContribution.note}</dd></div>
          <div className="md:col-span-2"><dt className="text-navy-400">Kryteria oceny</dt><dd>{o.evaluationCriteria.map((c) => `${c.name} (${c.maxPoints} pkt)`).join(' · ')}</dd></div>
          <div className="md:col-span-2"><dt className="text-navy-400">Załączniki</dt><dd>{o.requiredDocuments.map((d) => `${d.name}${d.mandatory ? ' (obowiązkowy)' : ''}`).join(' · ') || '—'}</dd></div>
        </dl>
        {match && <p className="mt-3 text-xs text-navy-500">Formularz: {FORM_MATCH_LABELS[match.status]}.</p>}
      </Card>
    )
  }
  return (
    <div className="space-y-4">
      <Card className="p-5">
        <div className="flex flex-wrap items-center gap-2">
          <ClipboardList className="h-5 w-5 text-teal-600" /><p className="font-semibold text-navy">Wymagania naboru – {p.name}</p>
          <Badge tone="mint">Baza wiedzy</Badge>{p.validity === 'historyczny' && <Badge tone="red">nabór historyczny</Badge>}
        </div>
        <p className="mt-1 text-sm text-navy-500">Zestawienie z dokumentów w bazie wiedzy. Puste pozycje oznaczają brak informacji w dokumentach – sprawdź regulamin u grantodawcy.</p>
        <dl className="mt-4 grid gap-x-6 gap-y-2 text-sm md:grid-cols-2">
          <div><dt className="text-navy-400">Program / edycja</dt><dd>{p.programme}{p.edition ? `, ${p.edition}` : ''}{p.callId ? ` · ${p.callId}` : ''}</dd></div>
          <div><dt className="text-navy-400">Instytucja</dt><dd>{p.institution}</dd></div>
          <div><dt className="text-navy-400">Akcja / sektor</dt><dd>{[p.action, p.sector].filter(Boolean).join(' · ') || NONE}</dd></div>
          <div><dt className="text-navy-400">Termin</dt><dd>{p.deadline ? new Date(p.deadline).toLocaleString(locale(), { dateStyle: 'long', timeStyle: 'short' }) : NONE}</dd></div>
          <div><dt className="text-navy-400">Kwota</dt><dd>{p.lumpSums ? `ryczałt do wyboru: ${p.lumpSums.map((x) => money(x, p.currency)).join(' albo ')}` : p.minGrant != null || p.maxGrant != null ? `${money(p.minGrant, p.currency) ?? '—'} – ${money(p.maxGrant, p.currency) ?? '—'}` : NONE}</dd></div>
          <div><dt className="text-navy-400">Model finansowania</dt><dd>{FUNDING_MODEL_LABELS[p.fundingModel]}</dd></div>
          <div><dt className="text-navy-400">Wkład własny / współfinansowanie</dt><dd>{p.coFinancing ?? NONE}</dd></div>
          <div><dt className="text-navy-400">Limit kosztów administracyjnych</dt><dd>{p.adminCostLimit ?? NONE}</dd></div>
          <div><dt className="text-navy-400">Czas realizacji</dt><dd>{p.durationMonths ? `${p.durationMonths.min ?? '—'}–${p.durationMonths.max ?? '—'} mies.` : NONE}</dd></div>
          <div><dt className="text-navy-400">Obszar</dt><dd>{p.geography ?? NONE}</dd></div>
          <div className="md:col-span-2"><dt className="text-navy-400">Wnioskodawcy</dt><dd>{p.applicants.length ? p.applicants.map((a) => <span key={a.type} className="mr-3 inline-flex items-center gap-1">{a.mode === 'not_eligible' ? <XCircle className="h-3.5 w-3.5 text-red-600" /> : <CheckCircle2 className="h-3.5 w-3.5 text-teal-600" />}{ORG_TYPE_LABELS[a.type]}<span className="text-navy-400">– {a.note}</span></span>) : NONE}</dd></div>
          <div className="md:col-span-2"><dt className="text-navy-400">Koszty niekwalifikowalne</dt><dd>{p.ineligibleCosts.join(' · ') || NONE}</dd></div>
          <div className="md:col-span-2"><dt className="text-navy-400">Język / limity znaków</dt><dd>{p.language}{p.charLimits ? ` · ${p.charLimits}` : ' · limity znaków: brak danych w bazie wiedzy'}</dd></div>
          <div className="md:col-span-2"><dt className="text-navy-400">Załączniki</dt><dd>{p.attachments.length ? p.attachments.map((a) => `${a.name}${a.mandatory ? ' (obowiązkowy)' : ''}`).join(' · ') : NONE}</dd></div>
          <div className="md:col-span-2"><dt className="text-navy-400">Dokumenty sprawozdawcze</dt><dd>{p.reportingDocs.join(' · ') || NONE}</dd></div>
        </dl>
      </Card>

      <Card className="p-5">
        <p className="flex items-center gap-2 font-semibold text-navy"><ListChecks className="h-5 w-5 text-teal-600" /> Kryteria oceny</p>
        {p.criteria.length ? (
          <table className="mt-3 w-full text-sm">
            <thead><tr className="text-left text-xs uppercase tracking-wide text-navy-400"><th className="py-1">Kryterium</th><th>Maks.</th><th>Próg</th></tr></thead>
            <tbody className="divide-y divide-navy-50">{p.criteria.map((c) => <tr key={c.name}><td className="py-1.5 pr-2">{c.name}</td><td>{c.maxPoints ?? <span className="text-navy-300">brak wagi</span>}</td><td>{c.minPoints ?? '—'}</td></tr>)}</tbody>
          </table>
        ) : <p className="mt-2 text-sm text-navy-500">Brak kryteriów oceny w dokumentach bazy wiedzy.</p>}
        {p.minTotalPoints != null && <p className="mt-2 text-sm text-navy-600">Minimalna łączna liczba punktów: <b>{p.minTotalPoints}</b>.</p>}
      </Card>

      <Card className="p-5">
        <p className="font-semibold text-navy">Fakty i ich źródła</p>
        <ul className="mt-3 space-y-2 text-sm">
          {p.facts.map((f, i) => (
            <li key={f.label} className="rounded-lg border border-navy-100 p-2.5">
              <p><span className="font-medium text-navy">{f.label}:</span> {f.value}</p>
              <p className="text-xs text-navy-500">{refs[i] === undefined ? 'Wyszukiwanie źródła…' : refs[i] ? `Źródło: ${refs[i]!.page != null ? `str. ${refs[i]!.page}` : 'bez numeracji stron'}${refs[i]!.section ? ` · ${refs[i]!.section}` : ''} – „${f.quote[1]}”` : 'Nie odnaleziono cytatu w indeksie – fakt wymaga weryfikacji.'}</p>
            </li>
          ))}
        </ul>
        <SourcesPanel className="mt-3" refs={refs.filter((r): r is SourceRef => !!r)} />
      </Card>

      {(p.notes.length > 0 || conflicts.length > 0) && (
        <Card className="border-amber-200 p-5">
          <p className="flex items-center gap-2 font-semibold text-navy"><AlertTriangle className="h-5 w-5 text-amber-500" /> Uwagi i rozbieżności</p>
          <ul className="mt-2 space-y-1.5 text-sm text-navy-600">{p.notes.map((n) => <li key={n}>• {n}</li>)}{conflicts.map((c) => <li key={c.id}>• <b>{c.title}:</b> {c.description}</li>)}</ul>
        </Card>
      )}
    </div>
  )
}

/**
 * Status formularza dla naboru. Przy braku potwierdzonego formularza użytkownik wybiera: przeszukanie bazy wiedzy,
 * wgranie oficjalnego formularza albo świadomy wybór szablonu alternatywnego (z ostrzeżeniem).
 */
export function FormMatchPanel({ o, d, match, onChoose, onUploadOfficial, onRevertUpload, uploading }: {
  o: Opportunity
  d: ApplicationDraft
  match: FormMatch
  onChoose: (formId: string, ack: boolean) => void
  onUploadOfficial: (file: File) => void
  onRevertUpload?: () => void
  uploading?: boolean
}) {
  const [choice, setChoice] = useState('')
  const [ack, setAck] = useState(false)
  const p = getProgramme(o.programmeId)
  const follow = d.docKind && d.docKind !== 'wniosek'
  const list = follow ? FOLLOW_UP_FORMS : APPLICATION_FORMS
  const blocking = match.status === 'brak' || match.status === 'niezgodny'
  const tone = match.status === 'potwierdzony' || match.status === 'wgrany' ? 'teal' : match.status === 'odtworzony' || match.status === 'demo' ? 'sand' : match.status === 'alternatywny' ? 'amber' : 'red'
  const uploadInput = (label: string) => (
    <label className={cn('pressable mt-2 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-navy-200 px-3 py-1.5 text-sm font-medium text-navy hover:bg-navy-50', uploading && 'pointer-events-none opacity-60')}>
      <Upload className="h-4 w-4" /> {uploading ? 'Odczytujemy plik…' : label}
      <input type="file" className="sr-only" accept=".pdf,.doc,.docx,.odt,.rtf" disabled={uploading} onChange={(e) => { const f = e.target.files?.[0]; if (f) onUploadOfficial(f); e.target.value = '' }} />
    </label>
  )
  const manual = (
          <div className="rounded-lg border border-amber-200 bg-amber-50/50 p-3 text-sm">
            <p className="font-medium text-navy">{blocking || match.status === 'alternatywny' ? '3. ' : ''}Wybierz szablon ręcznie</p>
            <Select value={choice} onChange={(e) => setChoice(e.target.value)} className="mt-2" aria-label="Szablon alternatywny">
              <option value="">— wybierz szablon —</option>
              {list.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
            </Select>
            <label className="mt-2 flex items-start gap-2 text-xs text-amber-900">
              <input type="checkbox" className="mt-0.5 h-4 w-4 accent-amber-600" checked={ack} onChange={(e) => setAck(e.target.checked)} />
              Rozumiem, że to szablon alternatywny: pola, limity znaków i oświadczenia mogą się różnić od formularza grantodawcy, a dokument trzeba przenieść do właściwego formularza.
            </label>
            <Button size="sm" className="mt-2" disabled={!choice || !ack} onClick={() => { onChoose(choice, ack); setAck(false); setChoice('') }}>Użyj szablonu alternatywnego</Button>
          </div>
  )
  return (
    <Card className={cn('p-5', blocking ? 'border-red-200' : match.status === 'alternatywny' ? 'border-amber-200' : '')}>
      <div className="flex flex-wrap items-center gap-2">
        <FileQuestion className={cn('h-5 w-5', blocking ? 'text-red-600' : 'text-teal-600')} />
        <p className="font-semibold text-navy">Formularz dla tego naboru</p>
        <Badge tone={tone}>{FORM_MATCH_LABELS[match.status]}</Badge>
        {match.formId && <Badge tone="neutral">{getForm(match.formId).name}</Badge>}
      </div>
      <ul className="mt-2 space-y-1 text-sm text-navy-600">{match.reasons.map((r) => <li key={r}>{r}</li>)}{match.warnings.map((w) => <li key={w} className="text-amber-800">⚠ {w}</li>)}</ul>
      {(blocking || match.status === 'alternatywny') && (
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          <div className="rounded-lg border border-navy-100 p-3 text-sm">
            <p className="font-medium text-navy">1. Przeszukaj bazę wiedzy</p>
            <p className="mt-0.5 text-navy-500">Sprawdź, czy w dokumentach jest formularz tego naboru.</p>
            <Link to={`/wiedza?q=${encodeURIComponent(`formularz wniosku ${p?.programme ?? o.name}`)}${p ? `&program=${p.id}` : ''}`}><Button size="sm" variant="outline" className="mt-2"><FileSearch className="h-4 w-4" /> Szukaj w bazie wiedzy</Button></Link>
          </div>
          <div className="rounded-lg border border-navy-100 p-3 text-sm">
            <p className="font-medium text-navy">2. Wgraj wzór formularza grantodawcy</p>
            <p className="mt-0.5 text-navy-500">Word (DOCX, DOC, ODT) albo PDF z tekstem. Odczytamy sekcje, pola, limity znaków i instrukcje – przed utworzeniem szablonu zobaczysz podgląd do poprawienia.</p>
            {uploadInput('Wybierz plik')}
          </div>
          {manual}
        </div>
      )}
      {match.status === 'wgrany' && onRevertUpload && (
        <div className="mt-3 flex flex-wrap gap-2">
          {uploadInput('Wgraj nowszą wersję wzoru')}
          <Button size="sm" variant="ghost" className="mt-2" onClick={onRevertUpload}>Wróć do szablonu naboru</Button>
        </div>
      )}
      {!blocking && match.status !== 'alternatywny' && match.status !== 'wgrany' && (
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer text-navy-500">Masz inny wzór formularza (np. nowszą wersję od grantodawcy)? Wgraj go</summary>
          <p className="mt-1 text-navy-500">Word lub PDF z tekstem. Zobaczysz podgląd pól przed zmianą szablonu – dotychczasowa treść projektu zostaje.</p>
          {uploadInput('Wgraj wzór formularza')}
        </details>
      )}
      {!blocking && match.status !== 'alternatywny' && match.status !== 'wgrany' && (
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer text-navy-500">Użyj innego szablonu (np. ten sam projekt jako uproszczona oferta 19a w gminie)</summary>
          <div className="mt-2 max-w-md">{manual}</div>
        </details>
      )}
      {blocking && <p className="mt-3 text-xs text-navy-400">{match.status === 'brak' ? NO_FORM_MESSAGE : 'Formularz niezgodny z naborem nie jest używany po cichu – wybierz jedną z opcji.'}</p>}
    </Card>
  )
}
