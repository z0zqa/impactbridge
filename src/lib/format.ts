import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { currency, locale, tr } from './edition'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** Kwota w walucie edycji (PLN w edycji polskiej, EUR w europejskiej). Nazwa zachowana dla zgodności. */
const money = new Map<string, Intl.NumberFormat>()
export const formatPLN = (n: number | null | undefined) => {
  if (n == null || isNaN(n)) return '—'
  const key = `${locale()}|${currency()}`
  if (!money.has(key)) money.set(key, new Intl.NumberFormat(locale(), { style: 'currency', currency: currency(), maximumFractionDigits: 0 }))
  return money.get(key)!.format(n)
}

export const formatDate = (iso: string | undefined) => {
  if (!iso) return '—'
  const d = new Date(iso)
  if (isNaN(d.getTime())) return '—'
  return d.toLocaleDateString(locale(), { day: 'numeric', month: 'long', year: 'numeric' })
}

export const formatShortDate = (iso: string) =>
  new Date(iso).toLocaleDateString(locale(), { day: 'numeric', month: 'short' })

export const formatMonth = (ym: string) => {
  if (!ym) return '—'
  const [y, m] = ym.split('-').map(Number)
  return new Date(y, m - 1, 1).toLocaleDateString(locale(), { month: 'long', year: 'numeric' })
}

export function startOfToday() {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d
}

export function daysUntil(iso: string) {
  const d = new Date(iso)
  d.setHours(0, 0, 0, 0)
  return Math.round((d.getTime() - startOfToday().getTime()) / 86_400_000)
}

/** Data ISO przesunięta o n dni względem dziś – dane demo „żyją” razem z datą prezentacji. */
export function isoFromToday(days: number) {
  const d = startOfToday()
  d.setDate(d.getDate() + days)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function monthFromToday(months: number) {
  const d = startOfToday()
  d.setDate(1)
  d.setMonth(d.getMonth() + months)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

export function addMonths(ym: string, months: number) {
  const [y, m] = ym.split('-').map(Number)
  const d = new Date(y, m - 1 + months, 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

export function deadlineLabel(iso: string) {
  const n = daysUntil(iso)
  if (n < 0) return tr('termin minął', 'deadline passed')
  if (n === 0) return tr('dziś', 'today')
  if (n === 1) return tr('jutro', 'tomorrow')
  return tr(`za ${n} dni`, `in ${n} days`)
}

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)

export function pluralPl(n: number, one: string, few: string, many: string) {
  if (n === 1) return one
  const m10 = n % 10, m100 = n % 100
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few
  return many
}
