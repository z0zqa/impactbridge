import { tr } from '@/lib/edition'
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
      <Field label={ngo ? tr('Nazwa organizacji', 'Organisation name') : tr('Nazwa firmy', 'Company name')} required><Input value={p.name} maxLength={120} onChange={(e) => set('name', e.target.value)} /></Field>
      {ngo ? <Field label={tr('Forma działalności', 'Legal form')} hint={tr('Np. fundacja, stowarzyszenie, grupa nieformalna', 'E.g. foundation, association, informal group')}><Input value={n.legalForm} maxLength={80} onChange={(e) => set('legalForm', e.target.value)} /></Field>
        : <Field label={tr('Branża', 'Industry')} required><Input value={b.industry} maxLength={80} onChange={(e) => set('industry', e.target.value)} placeholder={tr('Np. handel narzędziami, IT, budownictwo', 'E.g. tool retail, IT, construction')} /></Field>}
      <Field label={tr('Krótki opis', 'Short description')} required hint={tr('1–2 zdania – widoczne na karcie w wynikach wyszukiwania.', '1–2 sentences – shown on the card in search results.')} className="md:col-span-2"><Textarea rows={2} maxLength={400} value={p.description} onChange={(e) => set('description', e.target.value)} /></Field>
      <Field label={tr('Miejscowość', 'Town / city')}><Input value={p.city} maxLength={80} onChange={(e) => set('city', e.target.value)} /></Field>
      <Field label={tr('Województwo', 'Region')}><Select value={p.voivodeship} onChange={(e) => set('voivodeship', e.target.value)}><option value="">{tr('— wybierz —', '— choose —')}</option>{VOIVODESHIPS.map((v) => <option key={v} value={v}>{v}</option>)}</Select></Field>
      <Field label={tr('Zasięg działania', 'Reach')}><Select value={p.reach} onChange={(e) => set('reach', e.target.value)}>{REACH.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}</Select></Field>
      <Field label={ngo ? tr('Obszary tematyczne', 'Thematic areas') : tr('Obszary CSR / ESG', 'CSR / ESG areas')} className="md:col-span-2"><ChipSelect label={tr('Obszary', 'Areas')} options={THEMES} value={ngo ? n.themes : b.csrFocus} onChange={(v) => set(ngo ? 'themes' : 'csrFocus', v)} /></Field>
      <Field label={ngo ? tr('Jakiego wsparcia potrzebujecie?', 'What support do you need?') : tr('Jakie wsparcie możecie zaoferować?', 'What support can you offer?')} className="md:col-span-2"><ChipSelect label={tr('Rodzaj wsparcia', 'Type of support')} options={SUPPORT} value={ngo ? n.supportNeeded : b.supportTypes} onChange={(v) => set(ngo ? 'supportNeeded' : 'supportTypes', v)} /></Field>
      {!compact && (ngo ? (
        <>
          <Field label={tr('Misja', 'Mission')} className="md:col-span-2"><Textarea rows={3} maxLength={1000} value={n.mission} onChange={(e) => set('mission', e.target.value)} /></Field>
          <Field label={tr('Bieżące projekty', 'Current projects')} className="md:col-span-2"><Textarea rows={3} maxLength={2000} value={n.projects} onChange={(e) => set('projects', e.target.value)} /></Field>
          <Field label={tr('Opis potrzeb', 'Description of needs')} hint={tr('Konkretnie: czego, ile, na kiedy.', 'Specifically: what, how much, by when.')} className="md:col-span-2"><Textarea rows={2} maxLength={600} value={n.supportNote} onChange={(e) => set('supportNote', e.target.value)} /></Field>
          <Field label={tr('Współpraca z innymi organizacjami', 'Cooperation with other organisations')} className="md:col-span-2"><ChipSelect label={tr('Formy współpracy', 'Forms of cooperation')} options={COOPERATION} value={n.cooperation} onChange={(v) => set('cooperation', v)} /></Field>
        </>
      ) : (
        <Field label={tr('Zaangażowanie CSR / ESG', 'CSR / ESG engagement')} hint={tr('Np. program wolontariatu, zasady przekazywania darowizn.', 'E.g. volunteering programme, donation rules.')} className="md:col-span-2"><Textarea rows={3} maxLength={600} value={b.csrNote} onChange={(e) => set('csrNote', e.target.value)} /></Field>
      ))}
      {!compact && (
        <>
          <Field label={tr('Strona internetowa (opcjonalnie)', 'Website (optional)')}><Input value={p.website} maxLength={200} onChange={(e) => set('website', e.target.value)} placeholder={tr('np. www.przyklad.pl', 'e.g. www.example.org')} /></Field>
          <Field label={tr('Osoba kontaktowa', 'Contact person')}><Input value={p.contactName} maxLength={80} onChange={(e) => set('contactName', e.target.value)} /></Field>
          <Field label={tr('E-mail kontaktowy', 'Contact e-mail')} hint={tr('Widoczny tylko dla organizacji, z którymi współpracujecie.', 'Visible only to organisations you work with.')}><Input type="email" value={p.contactEmail ?? ''} maxLength={120} onChange={(e) => set('contactEmail', e.target.value)} /></Field>
        </>
      )}
      <div className="md:col-span-2"><Button type="submit" disabled={!valid} loading={busy}>{submitLabel}</Button></div>
    </form>
  )
}
