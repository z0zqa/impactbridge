/** Dziennik diagnostyczny dla panelu administratora (w pamięci, bez treści wniosków i danych osobowych). */
const MAX = 200
const events = []
export function logEvent(area, level, message, meta = {}) {
  events.unshift({ at: new Date().toISOString(), area, level, message: String(message).slice(0, 500), ...meta })
  if (events.length > MAX) events.length = MAX
}
export const recentEvents = (n = 100) => events.slice(0, n)
export const lastSuccess = {}
export function markSuccess(area) { lastSuccess[area] = new Date().toISOString() }
