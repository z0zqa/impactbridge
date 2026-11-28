import { useState } from 'react'
import { Button, Field, Input, Select, Textarea } from '@/components/ui'
import { ChipSelect } from '@/components/network'
import type { AccountKind, BusinessProfile, NgoProfile } from '@/lib/network/types'
import { COOPERATION, REACH, SUPPORT, THEMES, VOIVODESHIPS } from '@/lib/network/vocab'

export const EMPTY_NGO: NgoProfile = { name: '', description: '', mission: '', themes: [], city: '', voivodeship: '', reach: 'lokalny', website: '', contactName: '', contactEmail: '', projects: '', supportNeeded: [], supportNote: '', cooperation: [], legalForm: '' }
export const EMPTY_BUSINESS: BusinessProfile = { name: '', description: '', industry: '', city: '', voivodeship: '', reach: 'lokalny', website: '', contactName: '', contactEmail: '', csrFocus: [], supportTypes: [], csrNote: '' }

/**
 * Formularz profilu NGO albo firmy. `compact` = rejestracja (tylko pola potrzebne na start),
 * pełny = edycja profilu. Walidacja po stronie serwera; tu tylko blokada pustych pól wymaganych.
 */
export function ProfileForm<T extends NgoProfile | BusinessProfile>({ kind, initial, onSubmit, submitLabel, compact, busy }: { kind: AccountKind; initial: T; onSubmit: (p: T) => void; submitLabel: string; compact?: boolean; busy?: boolean }) {
  const [p, setP] = useState<T>(initial)
  const set = (k: string, v: unknown) => setP((x) => ({ ...x, [k]: v }))
  const ngo = kind === 'ngo'
  const n = p as NgoProfile, b = p as BusinessProfile
  const valid = p.name.trim().length >= 2 && p.description.trim().length >= 2 && (ngo || b.industry.trim().length >= 2)
  return (
    <form className="grid gap-4 md:grid-cols-2" onSubmit={(e) => { e.preventDefault(); if (valid) onSubmit(p) }}>
      <Field label={ngo ? 'Nazwa organizacji' : 'Nazwa firmy'} required><Input value={p.name} maxLength={120} onChange={(e) => set('name', e.target.value)} /></Field>
      {ngo ? <Field label="Forma działalności" hint="Np. fundacja, stowarzyszenie, grupa nieformalna"><Input value={n.legalForm} maxLength={80} onChange={(e) => set('legalForm', e.target.value)} /></Field>
        : <Field label="Branża" required><Input value={b.industry} maxLength={80} onChange={(e) => set('industry', e.target.value)} placeholder="Np. handel narzędziami, IT, budownictwo" /></Field>}
      <Field label="Krótki opis" required hint="1–2 zdania – widoczne na karcie w wynikach wyszukiwania." className="md:col-span-2"><Textarea rows={2} maxLength={400} value={p.description} onChange={(e) => set('description', e.target.value)} /></Field>
      <Field label="Miejscowość"><Input value={p.city} maxLength={80} onChange={(e) => set('city', e.target.value)} /></Field>
      <Field label="Województwo"><Select value={p.voivodeship} onChange={(e) => set('voivodeship', e.target.value)}><option value="">— wybierz —</option>{VOIVODESHIPS.map((v) => <option key={v} value={v}>{v}</option>)}</Select></Field>
      <Field label="Zasięg działania"><Select value={p.reach} onChange={(e) => set('reach', e.target.value)}>{REACH.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}</Select></Field>
      <Field label={ngo ? 'Obszary tematyczne' : 'Obszary CSR / ESG'} className="md:col-span-2"><ChipSelect label="Obszary" options={THEMES} value={ngo ? n.themes : b.csrFocus} onChange={(v) => set(ngo ? 'themes' : 'csrFocus', v)} /></Field>
      <Field label={ngo ? 'Jakiego wsparcia potrzebujecie?' : 'Jakie wsparcie możecie zaoferować?'} className="md:col-span-2"><ChipSelect label="Rodzaj wsparcia" options={SUPPORT} value={ngo ? n.supportNeeded : b.supportTypes} onChange={(v) => set(ngo ? 'supportNeeded' : 'supportTypes', v)} /></Field>
      {!compact && (ngo ? (
        <>
          <Field label="Misja" className="md:col-span-2"><Textarea rows={3} maxLength={1000} value={n.mission} onChange={(e) => set('mission', e.target.value)} /></Field>
          <Field label="Bieżące projekty" className="md:col-span-2"><Textarea rows={3} maxLength={2000} value={n.projects} onChange={(e) => set('projects', e.target.value)} /></Field>
          <Field label="Opis potrzeb" hint="Konkretnie: czego, ile, na kiedy." className="md:col-span-2"><Textarea rows={2} maxLength={600} value={n.supportNote} onChange={(e) => set('supportNote', e.target.value)} /></Field>
          <Field label="Współpraca z innymi organizacjami" className="md:col-span-2"><ChipSelect label="Formy współpracy" options={COOPERATION} value={n.cooperation} onChange={(v) => set('cooperation', v)} /></Field>
        </>
      ) : (
        <Field label="Zaangażowanie CSR / ESG" hint="Np. program wolontariatu, zasady przekazywania darowizn." className="md:col-span-2"><Textarea rows={3} maxLength={600} value={b.csrNote} onChange={(e) => set('csrNote', e.target.value)} /></Field>
      ))}
      {!compact && (
        <>
          <Field label="Strona internetowa (opcjonalnie)"><Input value={p.website} maxLength={200} onChange={(e) => set('website', e.target.value)} placeholder="np. www.przyklad.pl" /></Field>
          <Field label="Osoba kontaktowa"><Input value={p.contactName} maxLength={80} onChange={(e) => set('contactName', e.target.value)} /></Field>
          <Field label="E-mail kontaktowy" hint="Widoczny tylko dla organizacji, z którymi współpracujecie."><Input type="email" value={p.contactEmail ?? ''} maxLength={120} onChange={(e) => set('contactEmail', e.target.value)} /></Field>
        </>
      )}
      <div className="md:col-span-2"><Button type="submit" disabled={!valid} loading={busy}>{submitLabel}</Button></div>
    </form>
  )
}
