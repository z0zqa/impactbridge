import type { ApplicationDraft, OrgProfile, ProjectContent } from '@/types'
import type { KbDocument } from '@/knowledge/types'
import type { LiveOpportunity } from '@/lib/live/types'

/**
 * Warstwa przechowywania danych.
 * MVP: localStorage w przeglądarce użytkownika.
 * Docelowo: implementacja tego samego interfejsu na Supabase (auth + Postgres z RLS),
 * bez zmian w komponentach.
 */
export interface Preferences {
  /** Ile dni przed terminem przypominać o zapisanych naborach i wnioskach (0 = wyłączone). */
  deadlineReminderDays: number
  /** Pokazywać informacje o zmianach w zapisanych naborach. */
  notifyChanges: boolean
}
export const DEFAULT_PREFS: Preferences = { deadlineReminderDays: 14, notifyChanges: true }

export interface PersistedState {
  version: 1
  profile: OrgProfile | null
  applications: ApplicationDraft[]
  /** Treść projektu wspólna dla wszystkich wniosków (bloki + budżet). */
  content: ProjectContent
  favorites: string[]
  recent: string[]
  demoMode: boolean
  /** Który przykładowy projekt jest otwarty (tylko w magazynie przykładu). */
  demoCase?: 'rower' | 'zakatek'
  /** Użytkownik przeszedł ekran powitalny. */
  started: boolean
  /** Poprawki metadanych dokumentów bazy wiedzy wprowadzone w panelu administratora. */
  kbOverrides?: Record<string, Partial<KbDocument>>
  /** Kopie naborów na żywo, z których utworzono wnioski (wersja z chwili utworzenia / ostatniej weryfikacji). */
  liveSnapshots?: Record<string, LiveOpportunity>
  /** Preferencje powiadomień (przypomnienia o terminach, zmiany w zapisanych naborach). */
  prefs?: Preferences
}

export interface DataRepository {
  load(): PersistedState | null
  save(state: PersistedState): void
  clear(): void
}

const KEY = 'impactbridge:v1'
const SAMPLE_KEY = 'impactbridge:sample:v1'
const WORKSPACE_KEY = 'impactbridge:workspace'

/** Aktywna przestrzeń: konto użytkownika albo oddzielny przykładowy projekt. */
export type Workspace = 'user' | 'sample'
export function activeWorkspace(): Workspace {
  try { return localStorage.getItem(WORKSPACE_KEY) === 'sample' ? 'sample' : 'user' } catch { return 'user' }
}
export function setActiveWorkspace(w: Workspace) {
  try { localStorage.setItem(WORKSPACE_KEY, w) } catch { /* brak dostępu */ }
}

function repo(key: string): DataRepository {
  return {
    load() {
      try {
        const raw = localStorage.getItem(key)
        if (!raw) return null
        const parsed = JSON.parse(raw) as PersistedState
        return parsed?.version === 1 ? parsed : null
      } catch { return null }
    },
    save(state) { try { localStorage.setItem(key, JSON.stringify(state)) } catch { /* tryb prywatny – działa w pamięci */ } },
    clear() { try { localStorage.removeItem(key) } catch { /* ignoruj */ } },
  }
}

/** Przykładowy projekt jest przechowywany osobno – nie trafia do danych użytkownika. */
export const sampleRepository = repo(SAMPLE_KEY)

export const localRepository: DataRepository = {
  load() {
    try {
      const raw = localStorage.getItem(KEY)
      if (!raw) return null
      const parsed = JSON.parse(raw) as PersistedState
      return parsed?.version === 1 ? parsed : null
    } catch {
      return null
    }
  },
  save(state) {
    try {
      localStorage.setItem(KEY, JSON.stringify(state))
    } catch {
      /* brak dostępu do localStorage (tryb prywatny) – aplikacja działa w pamięci */
    }
  },
  clear() {
    try {
      localStorage.removeItem(KEY)
    } catch {
      /* ignoruj */
    }
  },
}
