import VOCAB from './vocab.json'
import { tr } from '@/lib/edition'

/** Słownik modułu Network – etykieta w języku interfejsu (getter: język ustalany po starcie aplikacji). */
type Item = { id: string; label: string; en?: string }
const loc = (xs: Item[]) => xs.map((x) => ({ id: x.id, get label() { return tr(x.label, x.en ?? x.label) } }))
const map = (xs: Item[]) => { const out: Record<string, string> = {}; for (const x of xs) Object.defineProperty(out, x.id, { get: () => tr(x.label, x.en ?? x.label), enumerable: true, configurable: true }); return out }
export const THEMES = loc(VOCAB.themes)
export const SUPPORT = loc(VOCAB.support)
export const COOPERATION = loc(VOCAB.cooperation)
export const REACH = loc(VOCAB.reach)
export const VOIVODESHIPS = VOCAB.voivodeships
export const REQUEST_STATUS = loc(VOCAB.requestStatus)
export const OFFER_STATUS = loc(VOCAB.offerStatus)
export const themeLabel = map(VOCAB.themes)
export const supportLabel = map(VOCAB.support)
export const coopLabel = map(VOCAB.cooperation)
export const reachLabel = map(VOCAB.reach)
export const statusLabel: Record<string, string> = map([...VOCAB.requestStatus, ...VOCAB.offerStatus])
export const connectionLabel: Record<string, string> = map([{ id: 'pending', label: 'Oczekuje', en: 'Pending' }, { id: 'accepted', label: 'Zaakceptowane', en: 'Accepted' }, { id: 'declined', label: 'Odrzucone', en: 'Declined' }])
