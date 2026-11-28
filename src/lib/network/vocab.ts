import VOCAB from './vocab.json'

const map = (xs: { id: string; label: string }[]) => Object.fromEntries(xs.map((x) => [x.id, x.label])) as Record<string, string>
export const THEMES = VOCAB.themes
export const SUPPORT = VOCAB.support
export const COOPERATION = VOCAB.cooperation
export const REACH = VOCAB.reach
export const VOIVODESHIPS = VOCAB.voivodeships
export const REQUEST_STATUS = VOCAB.requestStatus
export const OFFER_STATUS = VOCAB.offerStatus
export const themeLabel = map(VOCAB.themes)
export const supportLabel = map(VOCAB.support)
export const coopLabel = map(VOCAB.cooperation)
export const reachLabel = map(VOCAB.reach)
export const statusLabel: Record<string, string> = { ...map(VOCAB.requestStatus), ...map(VOCAB.offerStatus) }
export const connectionLabel: Record<string, string> = { pending: 'Oczekuje', accepted: 'Zaakceptowane', declined: 'Odrzucone' }
