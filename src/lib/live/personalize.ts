// Czyste funkcje personalizacji używane przez widoki (testowalne bez Reacta).
import type { OrgProfile } from '@/types'
import type { Funder, LiveOpportunity } from '@/lib/live/types'
import { matchLive, rankMatches } from '@/lib/live/matching'
import { EMPTY_PROFILE } from '@/data/demoProfile'

/** Obszary działalności z profilu → tematy katalogu grantodawców (te same identyfikatory co w wyszukiwarce). */
export const AREA_TO_THEME: Record<string, string> = { edukacja: 'edukacja', srodowisko: 'srodowisko', wlaczenie: 'wlaczenie', kultura: 'kultura', mlodziez: 'mlodziez', dzieci: 'dzieci', zdrowie: 'zdrowie', spolecznosc: 'lokalne', sport: 'sport', seniorzy: 'seniorzy', mobilnosc: 'mobilnosc' }
export const themesForAreas = (areas: readonly string[] | undefined) => new Set((areas ?? []).map((a) => AREA_TO_THEME[a]).filter(Boolean))

/**
 * Profil, z którym liczymy dopasowanie, po uwzględnieniu filtrów wyszukiwarki („sprawdź jako stowarzyszenie”, „inne województwo”).
 * Filtr działa też bez zapisanego profilu. Gdy filtr zmienia województwo, miasto i miejsce realizacji z profilu przestają obowiązywać
 * (inaczej nabór z nowego województwa odpadałby przez miasto z innego regionu).
 */
export function effectiveProfile(profile: OrgProfile | null, f: { applicant?: string; voivodeship?: string }): OrgProfile | null {
  if (!profile && !f.applicant && !f.voivodeship) return null
  const p = profile ?? EMPTY_PROFILE
  const otherRegion = !!f.voivodeship && f.voivodeship !== p.voivodeship
  return {
    ...p,
    orgType: (f.applicant || p.orgType) as OrgProfile['orgType'],
    voivodeship: (f.voivodeship || p.voivodeship) as OrgProfile['voivodeship'],
    ...(otherRegion ? { city: '', projectLocation: '' } : {}),
  }
}

/** Katalog: najpierw grantodawcy wspierający obszary z profilu (+2 za regionalnego grantodawcę z wybranego województwa). */
const TYPE_ORDER = ['korporacyjna', 'prywatna', 'publiczna', 'ue', 'samorzadowa', 'zagraniczna']
export const funderFit = (f: Funder, mine: Set<string>, region: string) => f.themes.filter((t) => mine.has(t)).length + (f.region && f.region === region ? 2 : 0)
export function rankFunders(funders: Funder[], mine: Set<string>, region: string): Funder[] {
  return funders
    .filter((f) => !region || !f.region || f.region === region)
    .sort((a, b) => funderFit(b, mine, region) - funderFit(a, mine, region) || TYPE_ORDER.indexOf(a.type) - TYPE_ORDER.indexOf(b.type) || a.name.localeCompare(b.name, 'pl'))
}

/** „Kto jeszcze finansuje podobne projekty”: co najmniej jeden wspólny temat z opisem projektu; regionalni tylko z województwa profilu. */
export function similarFunders(funders: Funder[], concepts: string[], region?: string | null, limit = 6): Funder[] {
  if (!concepts.length) return []
  const want = new Set(concepts)
  return funders
    .filter((f) => !f.region || f.region === region)
    .map((f) => ({ f, score: f.themes.filter((t) => want.has(t)).length * 2 + (f.region && f.region === region ? 1 : 0) + (f.type === 'korporacyjna' || f.type === 'prywatna' ? 0.5 : 0) }))
    .filter((x) => x.score >= 2)
    .sort((a, b) => b.score - a.score || a.f.name.localeCompare(b.f.name, 'pl'))
    .slice(0, limit)
    .map((x) => x.f)
}

/**
 * Nabory w panelu asystenta: najpierw zapisane przez użytkownika (w jego kolejności), potem otwarte nabory
 * uszeregowane według dopasowania do profilu – bez tych, do których organizacja nie może aplikować.
 * Bez profilu: zapisane i otwarte w kolejności z serwera.
 */
export function assistantCalls(saved: LiveOpportunity[], open: LiveOpportunity[], profile: OrgProfile | null, limit = 30): LiveOpportunity[] {
  const seen = new Set<string>()
  const out: LiveOpportunity[] = []
  const push = (o: LiveOpportunity) => { if (!seen.has(o.id)) { seen.add(o.id); out.push(o) } }
  saved.forEach(push)
  const rest = open.filter((o) => !seen.has(o.id))
  if (!profile) rest.forEach(push)
  else rankMatches(rest.map((o) => ({ o, m: matchLive(o, profile, null) }))).filter((x) => x.m.recommendation !== 'niedostepny').forEach((x) => push(x.o))
  return out.slice(0, limit)
}
