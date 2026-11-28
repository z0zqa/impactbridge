/** Typy modułu ImpactBridge Network (zgodne z /api/network/*). */
export type AccountKind = 'ngo' | 'business'

export interface NgoProfile {
  name: string; description: string; mission: string; themes: string[]; city: string; voivodeship: string; reach: string
  website: string; contactName: string; contactEmail?: string; projects: string; supportNeeded: string[]; supportNote: string
  cooperation: string[]; legalForm: string; demoRole?: string | null; demoCase?: 'rower' | 'zakatek' | null
}
export interface BusinessProfile {
  name: string; description: string; industry: string; city: string; voivodeship: string; reach: string
  website: string; contactName: string; contactEmail?: string; csrFocus: string[]; supportTypes: string[]; csrNote: string; demoRole?: string | null; demoCase?: 'rower' | 'zakatek' | null
}
export type AnyProfile = NgoProfile | BusinessProfile

export interface Account { id: string; kind: AccountKind; isDemo: boolean; profile: AnyProfile; updatedAt?: string }
export interface Brief { id: string; kind: AccountKind; isDemo: boolean; name: string; city: string; voivodeship: string }
export interface ConnectionRef { id: string; status: 'pending' | 'accepted' | 'declined'; direction: 'in' | 'out' }
export interface Fit { themes: string[]; support: string[]; cooperation: string[]; sameRegion: boolean }
export interface OrgCard { id: string; kind: AccountKind; isDemo: boolean; profile: AnyProfile; openListings: number; connection: ConnectionRef | null; fit: Fit | null }

export interface Listing {
  id: string; accountId: string; kind: 'request' | 'offer'; status: string
  title: string; description: string; supportTypes: string[]; reach: string; location: string
  project?: string; estimate?: string; conditions?: string; createdAt: string; updatedAt: string
  owner?: OrgCard
}
export interface Connection {
  id: string; fromId: string; toId: string; status: 'pending' | 'accepted' | 'declined'; message: string; createdAt: string; respondedAt: string | null
  direction: 'in' | 'out'; other: Brief; listing: { id: string; title: string } | null
}
export interface Message { id: string; fromId: string; toId: string; body: string; createdAt: string; readAt: string | null }
export interface Conversation { otherId: string; other: Brief; lastAt: string | null; count: number; unread: number; last: { body: string; fromId: string } | null }
export interface Dashboard {
  account: Account; listings: Listing[]; incoming: Connection[]; outgoing: Connection[]; partners: Connection[]; unread: number
  recommended: { business: OrgCard[]; ngo: OrgCard[] }
}
