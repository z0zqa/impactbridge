import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { ApplicationDraft, MatchResult, OrgProfile } from '@/types'
import { localRepository, type PersistedState } from '@/lib/storage'
import { OPPORTUNITIES, getOpportunity } from '@/data/opportunities'
import { DEMO_PROFILE } from '@/data/demoProfile'
import { matchAll } from '@/lib/matching'
import { createDraft } from '@/lib/application'

interface Toast { id: number; text: string; tone: 'ok' | 'info' | 'warn' }

interface AppStore {
  state: PersistedState
  matches: Record<string, MatchResult>
  hasProfile: boolean
  saveProfile: (p: OrgProfile) => void
  loadDemo: () => void
  startEmpty: () => void
  resetAll: () => void
  toggleFavorite: (id: string) => void
  markViewed: (id: string) => void
  createApplication: (opportunityId: string) => ApplicationDraft
  updateApplication: (id: string, updater: (d: ApplicationDraft) => ApplicationDraft) => void
  deleteApplication: (id: string) => void
  toasts: Toast[]
  notify: (text: string, tone?: Toast['tone']) => void
}

const INITIAL: PersistedState = { version: 1, profile: null, applications: [], favorites: [], recent: [], demoMode: false, started: false }

const Ctx = createContext<AppStore | null>(null)

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PersistedState>(() => {
    const loaded = localRepository.load()
    return loaded ? { ...INITIAL, ...loaded } : INITIAL
  })
  const [toasts, setToasts] = useState<Toast[]>([])
  const toastId = useRef(0)

  useEffect(() => {
    localRepository.save(state)
  }, [state])

  const notify = useCallback((text: string, tone: Toast['tone'] = 'ok') => {
    const id = ++toastId.current
    setToasts((t) => [...t, { id, text, tone }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200)
  }, [])

  const profile = state.profile
  const matches = useMemo(() => (profile ? matchAll(profile, OPPORTUNITIES) : {}), [profile])

  const store: AppStore = {
    state,
    matches,
    hasProfile: !!profile,
    toasts,
    notify,
    saveProfile: (p) => setState((s) => ({ ...s, profile: { ...p, updatedAt: new Date().toISOString() } })),
    loadDemo: () => setState({ ...INITIAL, profile: { ...DEMO_PROFILE, updatedAt: new Date().toISOString() }, demoMode: true, started: true }),
    startEmpty: () => setState({ ...INITIAL, started: true }),
    resetAll: () => {
      localRepository.clear()
      setState({ ...INITIAL })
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
    updateApplication: (id, updater) =>
      setState((s) => ({ ...s, applications: s.applications.map((a) => (a.id === id ? { ...updater(a), updatedAt: new Date().toISOString() } : a)) })),
    deleteApplication: (id) => setState((s) => ({ ...s, applications: s.applications.filter((a) => a.id !== id) })),
  }

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>
}

export function useStore() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useStore poza AppStoreProvider')
  return c
}
