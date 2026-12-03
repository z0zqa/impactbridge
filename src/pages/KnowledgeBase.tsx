import { tr } from '@/lib/edition'
import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AlertTriangle, BookOpen, Copy as CopyIcon, Files, Library, Pencil, RotateCcw, Search, Sparkles } from 'lucide-react'
import { Badge, Button, Card, Field, Input, Modal, PageHeader, Select, Textarea } from '@/components/ui'
import { useStore } from '@/store/AppStore'
import { isExampleDoc, loadManifest, locate, search, type SearchResult } from '@/knowledge/search'
import { CATEGORY_LABELS, LEVEL_LABELS, noSourceMessage, VALIDITY_LABELS, type DocCategory, type KbDocument, type KbManifest, type SourceRef } from '@/knowledge/types'
import { PROGRAMMES, getProgramme } from '@/knowledge/programmes'
import { SourceItem, type ResolvedSource } from '@/components/knowledge/SourcesPanel'
import { useAiStatus } from '@/components/knowledge/AiModeBadge'
import { PracticesLibrary } from '@/components/PracticesLibrary'
import { callAi } from '@/lib/ai/server'
import { cn } from '@/lib/format'

const EDITABLE: (keyof KbDocument)[] = ['title', 'institution', 'programme', 'edition', 'action', 'sector', 'country', 'publicationDate', 'applicablePeriod', 'version', 'officialStatus', 'sourceUrl', 'notes']
const FIELD_LABELS: Partial<Record<keyof KbDocument, string>> = {
  get title() { return tr('Tytuł', 'Title') }, get institution() { return tr('Instytucja', 'Institution') }, get programme() { return tr('Program', 'Programme') }, get edition() { return tr('Edycja / rok', 'Edition / year') }, get action() { return tr('Działanie / akcja', 'Action') }, get sector() { return tr('Sektor', 'Sector') }, get country() { return tr('Kraj', 'Country') },
  get category() { return tr('Typ dokumentu', 'Document type') }, get publicationDate() { return tr('Data publikacji', 'Publication date') }, get applicablePeriod() { return tr('Okres obowiązywania', 'Validity period') }, get version() { return tr('Wersja', 'Version') }, get officialStatus() { return tr('Status oficjalny', 'Official status') },
  get sourceUrl() { return tr('Adres źródła', 'Source URL') }, get level() { return tr('Wiarygodność', 'Reliability') }, get validity() { return tr('Aktualność', 'Validity') }, get notes() { return tr('Uwagi', 'Notes') }, get language() { return tr('Język', 'Language') }, get pages() { return tr('Strony', 'Pages') }, get originalFile() { return tr('Plik źródłowy', 'Source file') },
  get relatedForms() { return tr('Powiązane szablony formularzy', 'Linked form templates') }, get relatedProgrammes() { return tr('Powiązane programy', 'Linked programmes') },
}

function similarityLabel(c: number) {
  if (c >= 0.9) return tr('prawie identyczna treść – wariant (np. inny sektor) lub ta sama wersja', 'almost identical content – a variant (e.g. another sector) or the same version')
  if (c >= 0.7) return tr('jeden dokument zawiera drugi (np. instrukcja zawiera wzór formularza) albo to wersje tego samego wzoru', 'one document contains the other (e.g. guidance contains the form template) or they are versions of the same template')
  return tr('wspólny wzorzec lub fragmenty', 'shared pattern or passages')
}

interface QaAnswer { text: string | null; citations: SourceRef[]; mode: 'ai' | 'extractive' }

export default function KnowledgeBase() {
  const { state, setKbOverride, notify } = useStore()
  const [params] = useSearchParams()
  const [manifest, setManifest] = useState<KbManifest | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [f, setF] = useState({ text: '', category: '', level: '', validity: '' })
  const [editing, setEditing] = useState<KbDocument | null>(null)
  const [draft, setDraft] = useState<Partial<KbDocument>>({})
  const [q, setQ] = useState(params.get('q') ?? '')
  const [prog, setProg] = useState(params.get('program') ?? '')
  const [res, setRes] = useState<SearchResult | null>(null)
  const [qa, setQa] = useState<QaAnswer | null>(null)
  const [busy, setBusy] = useState(false)
  const [conflictRefs, setConflictRefs] = useState<Record<string, (SourceRef | null)[]>>({})
  const ai = useAiStatus()

  useEffect(() => { loadManifest().then(setManifest).catch((e) => setError((e as Error).message)) }, [state.kbOverrides])
  useEffect(() => {
    if (!manifest) return
    Promise.all(manifest.conflicts.map(async (c) => [c.id, await Promise.all(c.quotes.map(([d, t]) => locate(d, t)))] as const)).then((x) => setConflictRefs(Object.fromEntries(x)))
  }, [manifest])
  useEffect(() => { if (params.get('q')) void ask() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const docs = useMemo(() => (manifest?.documents ?? []).filter((d) =>
    (!f.text || `${d.title} ${d.programme ?? ''} ${d.institution ?? ''}`.toLowerCase().includes(f.text.toLowerCase()))
    && (!f.category || d.category === f.category) && (!f.level || String(d.level) === f.level) && (!f.validity || d.validity === f.validity)
    // przykłady wniosków nie są na liście domyślnie – to materiał do nauki wzorców (widoczne po wybraniu ich typu)
    && (f.category ? true : !isExampleDoc(d))), [manifest, f])
  const examples = useMemo(() => (manifest?.documents ?? []).filter(isExampleDoc), [manifest])
  const byId = (id: string) => manifest?.documents.find((d) => d.id === id)

  async function ask() {
    if (!q.trim()) return
    setBusy(true); setQa(null)
    try {
      const context = getProgramme(prog)?.context
      const r = await search(q, { context, limit: 6 })
      setRes(r)
      if (!r.sufficient) { setQa({ text: null, citations: [], mode: 'extractive' }); return }
      if (ai.mode === 'ai') {
        try {
          const out = await callAi<{ answer: string; citations: string[]; sufficient: boolean }>('kb-answer', { question: q, passages: r.hits.map((h) => ({ id: h.chunkId, doc: h.doc.title, page: h.page, level: h.doc.level, text: h.excerpt })) })
          const valid = out.citations.filter((c) => r.hits.some((h) => h.chunkId === c))
          if (!out.sufficient || !valid.length) setQa({ text: null, citations: [], mode: 'ai' })
          else setQa({ text: out.answer, citations: r.hits.filter((h) => valid.includes(h.chunkId)), mode: 'ai' })
          return
        } catch (e) { notify(tr(`${(e as Error).message} Pokazuję fragmenty źródeł.`, `${(e as Error).message} Showing source excerpts.`), 'warn') }
      }
      setQa({ text: null, citations: r.hits, mode: 'extractive' })
    } finally { setBusy(false) }
  }

  const overrides = state.kbOverrides ?? {}

  return (
    <div>
      <PageHeader title={tr('Baza wiedzy', 'Knowledge base')} description={tr('Dokumenty źródłowe, z których korzysta ImpactBridge: regulaminy, przewodniki, wzory formularzy i akty prawne. Każda odpowiedź asystenta wskazuje dokument, stronę i fragment.', 'Source documents used by ImpactBridge: call rules, guides, form templates and legal acts. Every assistant answer points to the document, page and passage.')} />
      {error && <Card className="mb-4 border-red-200 p-4 text-sm text-red-700">{error}</Card>}

      {/* Pytanie do bazy wiedzy */}
      <Card className="mb-5 p-5">
        <p className="flex items-center gap-2 font-semibold text-navy"><Search className="h-5 w-5 text-teal-600" />{tr(' Zapytaj bazę wiedzy', ' Ask the knowledge base')}</p>
        <div className="mt-3 grid gap-2 md:grid-cols-[1fr_280px_auto]">
          <Input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && ask()} placeholder={tr('np. Czy grupa nieformalna może złożyć wniosek KA210?', 'e.g. Can an informal group apply for KA210?')} aria-label={tr('Pytanie do bazy wiedzy', 'Question for the knowledge base')} />
          <Select value={prog} onChange={(e) => setProg(e.target.value)} aria-label={tr('Kontekst programu', 'Programme context')}>
            <option value="">{tr('Bez wskazania programu', 'No specific programme')}</option>
            {PROGRAMMES.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </Select>
          <Button onClick={ask} loading={busy}><Search className="h-4 w-4" />{tr(' Szukaj', ' Search')}</Button>
        </div>
        {qa && (
          <div className="mt-4 space-y-3">
            {res && !res.sufficient || (qa.mode === 'ai' && !qa.text && !qa.citations.length) ? (
              <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">{noSourceMessage()}</p>
            ) : (
              <>
                {qa.text ? <div className="rounded-lg border border-violet-200 bg-violet-50 p-3 text-sm text-violet-950"><Badge tone="violet" icon={<Sparkles className="h-3 w-3" />}>{tr('Odpowiedź modelu AI na podstawie cytowanych fragmentów', 'AI answer based on the quoted excerpts')}</Badge><p className="mt-2 whitespace-pre-line">{qa.text}</p></div>
                  : <p className="text-sm text-navy-600">{tr('Najtrafniejsze fragmenty dokumentów (bez modelu AI – przeczytaj źródła i wyciągnij wniosek samodzielnie):', 'Most relevant document excerpts (no AI model – read the sources and draw your own conclusion):')}</p>}
                <ul className="space-y-2">{qa.citations.map((h) => <SourceItem key={h.chunkId} s={{ ...h, doc: byId(h.docId) ?? null } as ResolvedSource} />)}</ul>
              </>
            )}
          </div>
        )}
      </Card>

      {/* Dokumenty */}
      <Card className="mb-5">
        <div className="border-b border-navy-100 p-5">
          <p className="flex items-center gap-2 font-semibold text-navy"><Library className="h-5 w-5 text-teal-600" />{tr(' Dokumenty (', ' Documents (')}{manifest ? docs.length : '…'})</p>
          <p className="mt-1 text-sm text-navy-500">{tr('Metadane pochodzą z dokumentów – puste pola oznaczają brak informacji (nie zgadujemy). Administrator może je poprawić; oryginalne pliki nie są usuwane ani nadpisywane.', 'Metadata comes from the documents – empty fields mean no information (we don’t guess). An administrator can correct it; original files are never deleted or overwritten.')}</p>
          <div className="mt-3 grid gap-2 md:grid-cols-4">
            <Input value={f.text} onChange={(e) => setF({ ...f, text: e.target.value })} placeholder={tr('Szukaj po tytule, programie…', 'Search by title, programme…')} aria-label={tr('Filtr tekstowy', 'Text filter')} />
            <Select value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })} aria-label={tr('Typ dokumentu', 'Document type')}><option value="">{tr('Wszystkie typy (14)', 'All types (14)')}</option>{Object.entries(CATEGORY_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select>
            <Select value={f.level} onChange={(e) => setF({ ...f, level: e.target.value })} aria-label={tr('Poziom wiarygodności', 'Reliability level')}><option value="">{tr('Każdy poziom wiarygodności', 'Any reliability level')}</option>{([1, 2, 3, 4] as const).map((l) => <option key={l} value={l}>{LEVEL_LABELS[l]}</option>)}</Select>
            <Select value={f.validity} onChange={(e) => setF({ ...f, validity: e.target.value })} aria-label={tr('Aktualność', 'Validity')}><option value="">{tr('Każda aktualność', 'Any validity')}</option>{Object.entries(VALIDITY_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select>
          </div>
        </div>
        <ul className="divide-y divide-navy-100">
          {docs.map((d) => (
            <li key={d.id} className="px-5 py-3.5">
              <details>
                <summary className="flex cursor-pointer flex-wrap items-center gap-2">
                  <span className="font-medium text-navy">{d.title}</span>
                  <Badge tone="sand">{CATEGORY_LABELS[d.category]}</Badge>
                  <Badge tone={d.level <= 2 ? 'teal' : d.level === 3 ? 'amber' : 'neutral'}>{tr('Poziom ', 'Level ')}{d.level}</Badge>
                  {d.validity !== 'aktualny' && <Badge tone={d.validity === 'historyczny' ? 'red' : 'neutral'}>{d.validity === 'historyczny' ? 'historyczny' : tr('do sprawdzenia', 'to check')}</Badge>}
                  {d.containsPersonalData && <Badge tone="violet">{tr('dane kontaktowe usunięte', 'contact details removed')}</Badge>}
                  {overrides[d.id] && <Badge tone="blue">{tr('metadane poprawione ręcznie', 'metadata corrected manually')}</Badge>}
                </summary>
                <div className="mt-3 grid grid-cols-1 gap-x-6 gap-y-1.5 text-sm [overflow-wrap:anywhere] md:grid-cols-2">
                  {(['institution', 'programme', 'edition', 'action', 'sector', 'country', 'publicationDate', 'applicablePeriod', 'version', 'officialStatus', 'language', 'pages', 'originalFile', 'sourceUrl'] as (keyof KbDocument)[]).map((k) => (
                    <p key={k}><span className="text-navy-400">{FIELD_LABELS[k] ?? k}: </span><span className="text-navy-700">{d[k] == null || d[k] === '' ? <i className="text-navy-400">{tr('brak danych', 'no data')}</i> : String(d[k])}</span></p>
                  ))}
                  <p className="md:col-span-2"><span className="text-navy-400">{tr('Wiarygodność', 'Reliability')}: </span>{LEVEL_LABELS[d.level]} · <span className="text-navy-400">{tr('Aktualność', 'Validity')}: </span>{VALIDITY_LABELS[d.validity]}</p>
                  {d.notes && <p className="md:col-span-2 text-navy-600"><span className="text-navy-400">{tr('Uwagi', 'Notes')}: </span>{d.notes}</p>}
                  <p className="md:col-span-2 text-xs text-navy-400">{tr('Indeks', 'Index')}: {d.chunks} {tr('fragmentów', 'passages')}, {Math.round(d.chars / 1000)} {tr('tys. znaków', 'k characters')}{d.relatedForms.length ? ` · ${tr('szablony', 'templates')}: ${d.relatedForms.join(', ')}` : ''}</p>
                </div>
                <div className="mt-3 flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => { setEditing(d); setDraft({}) }}><Pencil className="h-3.5 w-3.5" />{tr(' Edytuj metadane', ' Edit metadata')}</Button>
                  {overrides[d.id] && <Button size="sm" variant="ghost" onClick={() => { setKbOverride(d.id, null); notify(tr('Przywrócono metadane z rejestru', 'Metadata restored from the register'), 'info') }}><RotateCcw className="h-3.5 w-3.5" />{tr(' Przywróć oryginalne', ' Restore original')}</Button>}
                </div>
              </details>
            </li>
          ))}
        </ul>
        {!f.category && examples.length > 0 && (
          <details className="border-t border-navy-100 px-5 py-3.5 text-sm">
            <summary className="cursor-pointer text-navy-500">{tr('Materiały do nauki wzorców (', 'Pattern-learning materials (')}{examples.length}) – {tr('publiczne przykłady wniosków', 'public application examples')}</summary>
            <p className="mt-2 text-navy-500">{tr('Z tych przykładów asystent wyciąga strukturę dobrych odpowiedzi (szkielety w formularzu). Nie są źródłem zasad i nie pojawiają się w odpowiedziach jako cytowane dokumenty.', 'The assistant learns the structure of good answers from these examples (outlines in the form). They are not a source of rules and are never cited in answers.')}</p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-navy-600">{examples.map((d) => <li key={d.id}>{d.title}</li>)}</ul>
          </details>
        )}
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="p-5">
          <p className="flex items-center gap-2 font-semibold text-navy"><AlertTriangle className="h-5 w-5 text-amber-500" />{tr(' Rozbieżności między źródłami (', ' Conflicts between sources (')}{manifest?.conflicts.length ?? 0})</p>
          <p className="mt-1 text-sm text-navy-500">{tr('Asystent nie rozstrzyga rozbieżności sam – sygnalizuje je i wskazuje dokument nadrzędny do sprawdzenia.', 'The assistant does not resolve conflicts itself – it flags them and points to the governing document to check.')}</p>
          <ul className="mt-3 space-y-3">
            {manifest?.conflicts.map((c) => (
              <li key={c.id} className="rounded-lg border border-amber-200 bg-amber-50/50 p-3 text-sm">
                <p className="font-medium text-navy">{c.title}</p>
                <p className="mt-0.5 text-navy-600">{c.description}</p>
                <ul className="mt-2 space-y-1 text-xs text-navy-500">
                  {c.quotes.map(([docId, t], i) => {
                    const ref = conflictRefs[c.id]?.[i]
                    return <li key={i}>• {byId(docId)?.title ?? docId}{ref ? `, ${ref.page != null ? `str. ${ref.page}` : tr('bez numeracji stron', 'no page numbers')}` : ''}: „{t}”{ref === null ? tr(' (nie odnaleziono w indeksie)', ' (not found in the index)') : ''}</li>
                  })}
                </ul>
              </li>
            ))}
          </ul>
        </Card>
        <Card className="p-5">
          <p className="flex items-center gap-2 font-semibold text-navy"><Files className="h-5 w-5 text-teal-600" />{tr(' Duplikaty i wersje (', ' Duplicates and versions (')}{manifest?.similar.length ?? 0})</p>
          <p className="mt-1 text-sm text-navy-500">{tr('Wykryte na podstawie wspólnych fragmentów tekstu. Żaden dokument nie jest usuwany – oznaczamy tylko powiązania.', 'Detected from shared text passages. No document is deleted – we only mark the links.')}</p>
          <ul className="mt-3 space-y-2 text-sm">
            {manifest?.similar.slice(0, 14).map((s) => (
              <li key={`${s.a}-${s.b}`} className="rounded-lg border border-navy-100 p-2.5">
                <p className="text-navy"><CopyIcon className="mr-1 inline h-3.5 w-3.5 text-navy-400" />{byId(s.a)?.title ?? s.a} <span className="text-navy-400">↔</span> {byId(s.b)?.title ?? s.b}</p>
                <p className="text-xs text-navy-500">{Math.round(s.containment * 100)}% {tr('wspólnej treści', 'shared content')} – {similarityLabel(s.containment)}</p>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card className="mt-5 p-5">
        <p className="flex items-center gap-2 font-semibold text-navy"><BookOpen className="h-5 w-5 text-teal-600" />{tr(' Programy opisane w bazie wiedzy', ' Programmes described in the knowledge base')}</p>
        <p className="mt-1 text-sm text-navy-500">{tr('Strukturalne rekordy naborów zbudowane z dokumentów – każdy fakt ma cytat ze stroną. To nie są ogłoszenia: sprawdź aktualny regulamin.', 'Structured call records built from documents – every fact has a quote with a page. These are not announcements: check the current rules.')}</p>
        <ul className="mt-3 grid gap-2 md:grid-cols-2">
          {PROGRAMMES.map((p) => (
            <li key={p.id} className={cn('rounded-lg border p-3 text-sm', p.validity === 'historyczny' ? 'border-navy-100 bg-navy-50/40' : 'border-teal-100')}>
              <Link to={`/finansowanie/kb:${p.id}`} className="font-medium text-navy hover:text-teal-700">{p.name}</Link>
              <p className="text-xs text-navy-500">{p.facts.length} {tr('faktów ze źródłami', 'facts with sources')} · {p.formId ? `${tr('formularz', 'form')}: ${p.formBasis === 'wzor' ? tr('oficjalny wzór', 'official template') : tr('odtworzony z podręcznika', 'reconstructed from the guide')}` : tr('brak potwierdzonego formularza', 'no confirmed form')}{p.validity === 'historyczny' ? tr(' · historyczny', ' · historical') : ''}</p>
            </li>
          ))}
        </ul>
      </Card>

      <details className="mt-6 rounded-2xl border border-navy-100 bg-surface p-4">
        <summary className="cursor-pointer font-semibold text-navy">{tr('Dobre praktyki pisania wniosków', 'Grant-writing good practices')}</summary>
        <p className="mt-1 text-sm text-navy-500">{tr('Wskazówki z poradników i zwycięskich wniosków – każda ze wskazaniem źródła. Przykłady traktuj jako wzór struktury, nie gotowy tekst.', 'Tips from guides and successful applications – each with its source. Treat examples as a structural model, not ready-made text.')}</p>
        <div className="mt-4"><PracticesLibrary /></div>
      </details>

      <Modal open={!!editing} onClose={() => setEditing(null)} title={tr('Edycja metadanych dokumentu', 'Edit document metadata')} wide
        footer={<><Button variant="ghost" onClick={() => setEditing(null)}>{tr('Anuluj', 'Cancel')}</Button><Button onClick={() => { if (editing) { setKbOverride(editing.id, draft); notify(tr('Zapisano metadane – wyszukiwanie uwzględnia zmiany', 'Metadata saved – search uses the changes')) } setEditing(null) }}>{tr('Zapisz', 'Save')}</Button></>}>
        {editing && (
          <div className="grid gap-3 md:grid-cols-2">
            <p className="md:col-span-2 text-xs text-navy-500">{tr('Wpisuj tylko informacje potwierdzone w dokumencie lub u wydawcy. Puste pole = brak danych. Zmiany zapisują się w tej przeglądarce i nie modyfikują pliku źródłowego.', 'Enter only information confirmed in the document or by the publisher. Empty field = no data. Changes are saved in this browser and do not modify the source file.')}</p>
            <Field label={tr('Typ dokumentu', 'Document type')}><Select value={(draft.category ?? editing.category) as string} onChange={(e) => setDraft({ ...draft, category: e.target.value as DocCategory })}>{Object.entries(CATEGORY_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select></Field>
            <Field label={tr('Wiarygodność', 'Reliability')}><Select value={String(draft.level ?? editing.level)} onChange={(e) => setDraft({ ...draft, level: Number(e.target.value) as KbDocument['level'] })}>{([1, 2, 3, 4] as const).map((l) => <option key={l} value={l}>{LEVEL_LABELS[l]}</option>)}</Select></Field>
            <Field label={tr('Aktualność', 'Validity')}><Select value={draft.validity ?? editing.validity} onChange={(e) => setDraft({ ...draft, validity: e.target.value as KbDocument['validity'] })}>{Object.entries(VALIDITY_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select></Field>
            {EDITABLE.map((k) => (
              <Field key={k} label={FIELD_LABELS[k] ?? k} className={k === 'title' || k === 'notes' ? 'md:col-span-2' : ''}>
                {k === 'notes' ? <Textarea value={String(draft[k] ?? editing[k] ?? '')} onChange={(e) => setDraft({ ...draft, [k]: e.target.value || null })} />
                  : <Input value={String(draft[k] ?? editing[k] ?? '')} onChange={(e) => setDraft({ ...draft, [k]: e.target.value || null })} />}
              </Field>
            ))}
          </div>
        )}
      </Modal>
    </div>
  )
}
