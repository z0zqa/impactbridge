import type { ApplicationDraft, OrgProfile, ProjectContent } from '@/types'
import type { KbDocument } from '@/knowledge/types'
import type { LiveOpportunity } from '@/lib/live/types'

/**
 * Warstwa przechowywania danych.
 * MVP: localStorage w przeglądarce użytkownika.
 * Docelowo: implementacja tego samego interfejsu na Supabase (auth + Postgres z RLS),
 * bez zmian w komponentach.
 */
export interface PersistedState {
  version: 1
  profile: OrgProfile | null
  applications: ApplicationDraft[]
  /** Treść projektu wspólna dla wszystkich wniosków (bloki + budżet). */
  content: ProjectContent
  favorites: string[]
  recent: string[]
  demoMode: boolean
  /** Użytkownik przeszedł ekran powitalny. */
  started: boolean
  /** Poprawki metadanych dokumentów bazy wiedzy wprowadzone w panelu administratora. */
  kbOverrides?: Record<string, Partial<KbDocument>>
  /** Kopie naborów na żywo, z których utworzono wnioski (wersja z chwili utworzenia / ostatniej weryfikacji). */
  liveSnapshots?: Record<string, LiveOpportunity>
}

export interface DataRepository {
  load(): PersistedState | null
  save(state: PersistedState): void
  clear(): void
}

const KEY = 'impactbridge:v1'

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
