import { setBudgetCurrency } from '@/lib/edition'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { AnswerEntry, ApplicationDraft, BudgetLine, MatchResult, OrgProfile, SectionId, SectionState } from '@/types'
import type { KbDocument } from '@/knowledge/types'
import { setKbOverrides } from '@/knowledge/search'
import { followUpForm } from '@/knowledge/formMatch'
import { initReport, takePlanSnapshot } from '@/lib/report'
import type { LiveOpportunity } from '@/lib/live/types'
import { liveToOpportunity } from '@/lib/live/adapter'
import { DEFAULT_PREFS, activeWorkspace, localRepository, sampleRepository, setActiveWorkspace, type PersistedState, type Preferences, type Workspace } from '@/lib/storage'
import { KB_OPPORTUNITIES, getOpportunity, demoOpportunities, type DemoCase } from '@/data/opportunities'
import { DEMO_PROFILE } from '@/data/demoProfile'
import { SENIOR_PROFILE, seniorContent } from '@/data/demoSenior'
import { matchAll } from '@/lib/matching'
import { createDraft, emptyContent, normalizeContent } from '@/lib/application'

interface Toast { id: number; text: string; tone: 'ok' | 'info' | 'warn'; leaving?: boolean }

interface AppStore {
  state: PersistedState
  /** Konto użytkownika albo przykładowy projekt (oddzielne dane). */
  workspace: Workspace
  enterSample: () => void
  exitSample: () => void
  matches: Record<string, MatchResult>
  hasProfile: boolean
  saveProfile: (p: OrgProfile) => void
  loadDemo: (demoCase?: DemoCase) => void
  startEmpty: () => void
  resetAll: () => void
  toggleFavorite: (id: string) => void
  markViewed: (id: string) => void
  createApplication: (opportunityId: string) => ApplicationDraft
  /** Korekta lub sprawozdanie do istniejącego wniosku – ten sam nabór, plan skopiowany z wniosku. */
  createReport: (applicationId: string, kind?: 'sprawozdanie' | 'korekta') => ApplicationDraft
  /** Zapis odpowiedzi na brakujące pytania (bank odpowiedzi wspólny dla wszystkich formularzy). */
  saveAnswers: (entries: Record<string, { question: string; answer: string }>) => void
  setKbOverride: (docId: string, patch: Partial<KbDocument> | null) => void
  /** Wniosek z naboru znalezionego na żywo – zapisuje kopię zweryfikowanych danych naboru. */
  createApplicationFromLive: (o: LiveOpportunity) => ApplicationDraft
  /** Aktualizacja kopii naboru po weryfikacji (np. zmiana terminu). */
  updateLiveSnapshot: (o: LiveOpportunity) => void
  updateApplication: (id: string, updater: (d: ApplicationDraft) => ApplicationDraft) => void
  deleteApplication: (id: string) => void
  /** Zmiana bloku wspólnej treści projektu. */
  updateBlock: (id: SectionId, patch: Partial<SectionState>) => void
  updateBlocks: (patches: Partial<Record<SectionId, SectionState>>) => void
  setBudget: (lines: BudgetLine[]) => void
  setPrefs: (patch: Partial<Preferences>) => void
  toasts: Toast[]
  notify: (text: string, tone?: Toast['tone']) => void
  dismissToast: (id: number) => void
}

const INITIAL: PersistedState = { version: 1, profile: null, applications: [], content: emptyContent(), favorites: [], recent: [], demoMode: false, started: false }

const freshSample = (demoCase: DemoCase = 'rower'): PersistedState => demoCase === 'senior'
  ? { ...INITIAL, content: seniorContent(emptyContent()), profile: { ...SENIOR_PROFILE, updatedAt: new Date().toISOString() }, demoMode: true, started: true, demoCase }
  : { ...INITIAL, content: emptyContent(), profile: { ...DEMO_PROFILE, updatedAt: new Date().toISOString() }, demoMode: true, started: true, demoCase }
/** Przykładowy projekt (pracownia rowerowa) – w osobnym magazynie, nigdy w danych użytkownika. */
function sampleState(): PersistedState {
  const s = sampleRepository.load()
  return s ? { ...INITIAL, ...s, content: normalizeContent(s.content) } : freshSample()
}

const Ctx = createContext<AppStore | null>(null)

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [workspace, setWorkspace] = useState<Workspace>(() => activeWorkspace())
  const [state, setState] = useState<PersistedState>(() => {
    if (activeWorkspace() === 'sample') return sampleState()
    const loaded = localRepository.load()
    if (!loaded) return INITIAL
    // Migracja: dawniej treść była zapisana w każdym szkicu – przenosimy najnowszą do wspólnej bazy treści.
    let content = loaded.content
    if (!content) {
      const latest = [...(loaded.applications ?? [])].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0]
      content = { blocks: latest?.sections ?? emptyContent().blocks, budget: [] }
    }
    for (const o of Object.values(loaded.liveSnapshots ?? {})) liveToOpportunity(o)
    return { ...INITIAL, ...loaded, content: normalizeContent(content) }
  })
  const [toasts, setToasts] = useState<Toast[]>([])
  const toastId = useRef(0)

  useEffect(() => {
    ;(workspace === 'sample' ? sampleRepository : localRepository).save(state)
  }, [state, workspace])
  // poprawki metadanych z panelu bazy wiedzy wpływają na wyszukiwanie i filtrowanie
  setKbOverrides(state.kbOverrides ?? {})

  const dismissToast = useCallback((id: number) => {
    setToasts((t) => t.map((x) => (x.id === id ? { ...x, leaving: true } : x)))
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 240)
  }, [])
  const notify = useCallback((text: string, tone: Toast['tone'] = 'ok') => {
    const id = ++toastId.current
    setToasts((t) => [...t.slice(-2), { id, text, tone }])
    // czas zależny od długości tekstu – dłuższy komunikat da się spokojnie przeczytać
    const ms = Math.min(9000, Math.max(3000, 1800 + text.length * 45))
    setTimeout(() => dismissToast(id), ms)
  }, [dismissToast])

  const profile = state.profile
  // waluta budżetu z profilu obowiązuje we wszystkich kwotach projektu (formatPLN i budżet)
  setBudgetCurrency(profile?.budgetCurrency ?? null)
  // fikcyjne nabory tylko w przykładowym projekcie
  const matches = useMemo(() => (profile ? matchAll(profile, workspace === 'sample' ? [...demoOpportunities(state.demoCase), ...KB_OPPORTUNITIES] : KB_OPPORTUNITIES) : {}), [profile, workspace, state.demoCase])

  const store: AppStore = {
    state,
    workspace,
    enterSample: () => {
      localRepository.save(state)
      setActiveWorkspace('sample'); setWorkspace('sample'); setState(sampleState())
    },
    exitSample: () => {
      sampleRepository.save(state)
      setActiveWorkspace('user'); setWorkspace('user')
      const loaded = localRepository.load()
      setState(loaded ? { ...INITIAL, ...loaded, content: normalizeContent(loaded.content) } : INITIAL)
    },
    matches,
    hasProfile: !!profile,
    toasts,
    notify,
    dismissToast,
    saveProfile: (p) => setState((s) => ({ ...s, profile: { ...p, updatedAt: new Date().toISOString() } })),
    setPrefs: (patch) => setState((s) => ({ ...s, prefs: { ...DEFAULT_PREFS, ...s.prefs, ...patch } })),
    loadDemo: (demoCase = 'rower') => { if (workspace !== 'sample') localRepository.save(state); setActiveWorkspace('sample'); setWorkspace('sample'); setState(freshSample(demoCase)) },
    startEmpty: () => setState({ ...INITIAL, content: emptyContent(), started: true }),
    resetAll: () => {
      ;(workspace === 'sample' ? sampleRepository : localRepository).clear()
      setState({ ...INITIAL, content: emptyContent() })
    },
    toggleFavorite: (id) =>
      setState((s) => ({ ...s, favorites: s.favorites.includes(id) ? s.favorites.filter((x) => x !== id) : [...s.favorites, id] })),
    markViewed: (id) => setState((s) => (s.recent[0] === id ? s : { ...s, recent: [id, ...s.recent.filter((x) => x !== id)].slice(0, 6) })),
    createApplication: (opportunityId) => {
      const o = getOpportunity(opportunityId)!
      const d = createDraft(o, state.profile ?? DEMO_PROFILE)
      setState((s) => ({ ...s, applications: [d, ...s.applications] }))
      return d
    },
    createReport: (applicationId, kind = 'sprawozdanie') => {
      const src = state.applications.find((a) => a.id === applicationId)!
      const o = getOpportunity(src.opportunityId)!
      const expected = followUpForm(src.formId ?? o.formId, kind)
      const planSnapshot = takePlanSnapshot(src, state.content, state.profile)
      const d: ApplicationDraft = {
        ...createDraft(o, state.profile ?? DEMO_PROFILE),
        title: `${kind === 'korekta' ? 'Korekta' : 'Sprawozdanie'} – ${src.title}`,
        formId: expected ?? undefined, expectedFormId: expected, docKind: kind === 'korekta' ? 'korekta' : 'sprawozdanie_koncowe',
        parentId: src.id, planSnapshot, attachments: {},
        report: kind === 'sprawozdanie' ? initReport(planSnapshot, state.profile) : undefined,
        award: src.award ? { ...src.award } : undefined,
      }
      setState((s) => ({ ...s, applications: [d, ...s.applications] }))
      return d
    },
    createApplicationFromLive: (lo) => {
      const o = liveToOpportunity(lo)
      const d = { ...createDraft(o, state.profile ?? DEMO_PROFILE), title: state.profile?.projectTitle || o.name }
      setState((s) => ({ ...s, liveSnapshots: { ...(s.liveSnapshots ?? {}), [lo.id]: lo }, applications: [d, ...s.applications] }))
      return d
    },
    updateLiveSnapshot: (lo) => { liveToOpportunity(lo); setState((s) => (s.liveSnapshots?.[lo.id] ? { ...s, liveSnapshots: { ...s.liveSnapshots, [lo.id]: lo } } : s)) },
    saveAnswers: (entries) => setState((s) => {
      const now = new Date().toISOString()
      const answers: Record<string, AnswerEntry> = { ...(s.content.answers ?? {}) }
      for (const [k, v] of Object.entries(entries)) {
        if (v.answer.trim()) answers[k] = { question: v.question, answer: v.answer.trim(), updatedAt: now }
        else delete answers[k]
      }
      return { ...s, content: { ...s.content, answers, updatedAt: now } }
    }),
    setKbOverride: (docId, patch) => setState((s) => {
      const o = { ...(s.kbOverrides ?? {}) }
      if (patch) o[docId] = { ...(o[docId] ?? {}), ...patch }
      else delete o[docId]
      return { ...s, kbOverrides: o }
    }),
    updateApplication: (id, updater) =>
      setState((s) => ({ ...s, applications: s.applications.map((a) => (a.id === id ? { ...updater(a), updatedAt: new Date().toISOString() } : a)) })),
    deleteApplication: (id) => setState((s) => ({ ...s, applications: s.applications.filter((a) => a.id !== id) })),
    updateBlock: (id, patch) =>
      setState((s) => ({ ...s, content: { ...s.content, updatedAt: new Date().toISOString(), blocks: { ...s.content.blocks, [id]: { ...s.content.blocks[id], ...patch, updatedAt: new Date().toISOString() } } } })),
    updateBlocks: (patches) =>
      setState((s) => ({ ...s, content: { ...s.content, updatedAt: new Date().toISOString(), blocks: { ...s.content.blocks, ...patches } as typeof s.content.blocks } })),
    setBudget: (lines) => setState((s) => ({ ...s, content: { ...s.content, budget: lines, updatedAt: new Date().toISOString() } })),
  }

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>
}

export function useStore() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useStore poza AppStoreProvider')
  return c
}
