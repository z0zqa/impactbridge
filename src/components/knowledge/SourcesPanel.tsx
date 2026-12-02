import { tr } from '@/lib/edition'
import { useEffect, useState } from 'react'
import { BookMarked, ChevronDown, ExternalLink, FileSearch, Loader2 } from 'lucide-react'
import { Badge } from '@/components/ui'
import { cn } from '@/lib/format'
import { getDocument, search } from '@/knowledge/search'
import { CATEGORY_LABELS, noSourceMessage, type KbDocument, type RetrievalContext, type RetrievalFilters, type SourceRef } from '@/knowledge/types'

export interface ResolvedSource extends SourceRef { doc: KbDocument | null }

export async function resolveRefs(refs: SourceRef[]): Promise<ResolvedSource[]> {
  return Promise.all(refs.map(async (r) => ({ ...r, doc: await getDocument(r.docId) })))
}

export function SourceItem({ s }: { s: ResolvedSource }) {
  const d = s.doc
  return (
    <li className="rounded-lg border border-navy-100 bg-surface p-3 text-sm">
      <div className="flex flex-wrap items-center gap-1.5">
        <p className="font-medium text-navy">{d?.title ?? s.docId}</p>
        {d && <Badge tone={d.level <= 2 ? 'teal' : d.level === 3 ? 'amber' : 'neutral'}>{d.level === 3 ? tr('przykład – nie reguła', 'example – not a rule') : `poziom ${d.level}`}</Badge>}
        {d?.validity === 'historyczny' && <Badge tone="red">{tr('historyczny', 'historical')}</Badge>}
        {d?.validity === 'do_sprawdzenia' && <Badge tone="neutral">{tr('aktualność do sprawdzenia', 'validity to check')}</Badge>}
      </div>
      <p className="mt-0.5 text-xs text-navy-500">
        {s.page != null ? `str. ${s.page}` : tr('dokument bez numeracji stron', 'document without page numbers')}{s.section ? ` · ${s.section}` : ''}
        {d ? ` · ${CATEGORY_LABELS[d.category]}` : ''}{d?.publicationDate ? ` · ${d.publicationDate}` : ''}{d?.version ? ` · ${d.version}` : ''}
      </p>
      <blockquote className="mt-1.5 border-l-2 border-teal-200 pl-2 text-navy-700">{s.excerpt}</blockquote>
      <p className="mt-1 text-xs">
        {d?.sourceUrl
          ? <a href={d.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-teal-700 underline">{tr('Źródło ', 'Source ')}<ExternalLink className="h-3 w-3" /></a>
          : <span className="text-navy-400">{tr('Brak adresu źródła w metadanych (plik: ', 'No source URL in the metadata (file: ')}{d?.originalFile ?? '—'})</span>}
      </p>
    </li>
  )
}

/**
 * „Źródła wykorzystane przez ImpactBridge” – zwijany panel z dokumentami, stronami i fragmentami.
 * Podaj `refs` (znane odwołania) albo `query` (wyszukanie po rozwinięciu). Bez potwierdzenia pokazujemy
 * komunikat o braku źródeł – nigdy nie generujemy cytatów.
 */
export function SourcesPanel({ refs, query, context, filters, title = tr('Źródła wykorzystane przez ImpactBridge', 'Sources used by ImpactBridge'), defaultOpen = false, className }: {
  refs?: SourceRef[]
  query?: string
  context?: RetrievalContext
  filters?: RetrievalFilters
  title?: string
  defaultOpen?: boolean
  className?: string
}) {
  const [open, setOpen] = useState(defaultOpen)
  const [items, setItems] = useState<ResolvedSource[] | null>(null)
  const [sufficient, setSufficient] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const key = JSON.stringify([refs?.map((r) => r.chunkId), query, context, filters])

  useEffect(() => { setItems(null) }, [key])
  useEffect(() => {
    if (!open || items) return
    let alive = true
    ;(async () => {
      try {
        if (refs) { const r = await resolveRefs(refs); if (alive) { setItems(r); setSufficient(r.length > 0) } }
        else if (query) {
          const r = await search(query, { context, filters, limit: 4, perDoc: 2 })
          if (alive) { setItems(r.sufficient ? r.hits.map((h) => ({ ...h, doc: h.doc })) : []); setSufficient(r.sufficient) }
        } else if (alive) { setItems([]); setSufficient(false) }
      } catch (e) { if (alive) { setError((e as Error).message); setItems([]) } }
    })()
    return () => { alive = false }
  }, [open, items, refs, query, context, filters])

  return (
    <div className={cn('rounded-xl border border-navy-100 bg-canvas/60', className)}>
      <button onClick={() => setOpen(!open)} className="flex w-full items-center justify-between px-3 py-2 text-left text-sm font-medium text-navy" aria-expanded={open}>
        <span className="flex items-center gap-1.5"><BookMarked className="h-4 w-4 text-teal-600" /> {title}{refs ? ` (${refs.length})` : ''}</span>
        <ChevronDown className={cn('h-4 w-4 transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <div className="border-t border-navy-100 p-3">
          {items == null ? <p className="flex items-center gap-2 text-sm text-navy-500"><Loader2 className="h-4 w-4 animate-spin" />{tr(' Przeszukiwanie bazy wiedzy…', ' Searching the knowledge base…')}</p>
            : error ? <p className="text-sm text-red-700">{error}</p>
            : !items.length || !sufficient ? <p className="flex items-center gap-2 text-sm text-navy-600"><FileSearch className="h-4 w-4 text-navy-400" /> {noSourceMessage()}</p>
            : <ul className="space-y-2">{items.map((s) => <SourceItem key={s.chunkId} s={s} />)}</ul>}
          <p className="mt-2 text-xs text-navy-400">{tr('Wyszukiwanie pełnotekstowe z filtrami metadanych i priorytetem dokumentów właściwego programu. Przykłady dofinansowanych wniosków są ilustracją, nie regułą.', 'Full-text search with metadata filters, prioritising documents of the relevant programme. Funded application examples are illustrations, not rules.')}</p>
        </div>
      )}
    </div>
  )
}
