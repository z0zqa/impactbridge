import { useMemo, useState } from 'react'
import { AlertTriangle, CheckCircle2, ExternalLink, HelpCircle, Info } from 'lucide-react'
import type { OrgProfile } from '@/types'
import { Badge, Field, Input, Select } from '@/components/ui'
import { cn } from '@/lib/format'
import { countryName, EU_COUNTRIES, flag, tr } from '@/lib/edition'
import { countryConfig, legalFormById } from '@/lib/org/config'
import { countryLegalForms, getIdentifier, identifierFields, identifierLabel, legalFormLabel, profileCountry, profileLegalForm, setIdentifier, validateIdentifier } from '@/lib/org/profile-fields'
import type { Requirement } from '@/lib/org/types'

/**
 * Dane identyfikacyjne organizacji dopasowane do kraju i formy prawnej:
 * KROK 1 kraj → KROK 2 forma prawna → KROK 3 tylko pola, które jej dotyczą (z formatem, przykładem i podpowiedzią, gdzie znaleźć numer).
 * Profil można zapisać z brakami; grupy nieformalne nie widzą pól rejestrowych ani podatkowych.
 */
const REQ: Record<Requirement, { pl: string; en: string; tone: 'red' | 'neutral' | 'blue' }> = {
  mandatory: { pl: 'zwykle wymagany', en: 'usually required', tone: 'red' },
  conditional: { pl: 'zależnie od sytuacji', en: 'depends on situation', tone: 'blue' },
  optional: { pl: 'opcjonalny', en: 'optional', tone: 'neutral' },
}

export function OrgIdentityFields({ p, onChange }: { p: OrgProfile; onChange: (next: OrgProfile) => void }) {
  const country = profileCountry(p)
  const cfg = countryConfig(country)
  const form = profileLegalForm(p)
  const fields = useMemo(() => identifierFields(form).filter((f) => !(f.def.kind === 'eu')), [form])
  const euFields = useMemo(() => identifierFields(form).filter((f) => f.def.kind === 'eu'), [form])
  const [q, setQ] = useState('')
  const informal = form?.category === 'informal' || p.registrationStatus === 'informal'
  const status = p.registrationStatus ?? (informal ? 'informal' : 'registered')

  const pickCountry = (c: string) => onChange({ ...p, country: c, legalForm: undefined, orgType: '' })
  const pickForm = (id: string) => {
    const f = legalFormById(id)
    if (!f) return
    onChange({ ...p, legalForm: f.id, orgType: f.orgType, registrationStatus: f.category === 'informal' ? 'informal' : p.registrationStatus === 'informal' ? 'registered' : p.registrationStatus ?? 'registered' })
  }
  const countries = EU_COUNTRIES.filter(([c, en, pl]) => !q || `${c} ${en} ${pl}`.toLowerCase().includes(q.toLowerCase()))

  return (
    <>
      <Field label={tr('Kraj rejestracji organizacji', 'Country where the organisation is based')} required hint={tr('Od kraju zależą formy prawne, numery rejestrowe i podatkowe oraz źródła finansowania.', 'The country determines legal forms, registration and tax numbers, and funding sources.')}>
        <div className="space-y-2">
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr('Szukaj kraju…', 'Search country…')} aria-label={tr('Szukaj kraju', 'Search country')} />
          <Select value={country} onChange={(e) => pickCountry(e.target.value)} aria-label={tr('Kraj', 'Country')}>
            {countries.map(([c]) => <option key={c} value={c}>{flag(c)} {countryName(c)}</option>)}
            {!countries.some(([c]) => c === country) && <option value={country}>{flag(country)} {countryName(country)}</option>}
          </Select>
        </div>
      </Field>

      <Field label={tr('Forma prawna', 'Legal form')} required hint={tr('Wybierz formę z rejestru Twojego kraju. Od niej zależy, które numery pokażemy.', 'Choose the form used in your country. It determines which numbers we ask for.')}>
        <Select value={form?.id ?? ''} onChange={(e) => pickForm(e.target.value)}>
          <option value="">{tr('Wybierz…', 'Choose…')}</option>
          {countryLegalForms(country).map((f) => <option key={f.id} value={f.id}>{legalFormLabel(f)}</option>)}
        </Select>
      </Field>

      {form && form.category !== 'informal' && (
        <Field label={tr('Stan rejestracji', 'Registration status')} className="md:col-span-2">
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={tr('Stan rejestracji', 'Registration status')}>
            {([['registered', tr('Zarejestrowana', 'Registered')], ['in_registration', tr('W trakcie rejestracji / nowa organizacja', 'Being registered / newly established')]] as const).map(([v, l]) => (
              <button key={v} type="button" role="radio" aria-checked={status === v} onClick={() => onChange({ ...p, registrationStatus: v })}
                className={cn('pressable rounded-full border px-3.5 py-1.5 text-sm', status === v ? 'border-teal-500 bg-teal-50 text-teal-800' : 'border-navy-100 bg-surface text-navy-600')}>{l}</button>
            ))}
          </div>
        </Field>
      )}

      {form?.notePl && <p className="flex gap-2 rounded-xl bg-mint p-3 text-sm text-teal-900 md:col-span-2"><Info className="mt-0.5 h-4 w-4 shrink-0" />{tr(form.notePl, form.noteEn ?? form.notePl)}</p>}

      {informal ? (
        <div className="space-y-3 rounded-xl border border-navy-100 p-4 md:col-span-2">
          <p className="text-sm text-navy-700">{tr('Grupa nieformalna nie podaje numerów rejestrowych ani podatkowych.', 'An informal group does not provide registration or tax numbers.')} {cfg ? tr(cfg.informalPl, cfg.informalEn) : ''}</p>
          <SponsorFields p={p} onChange={onChange} />
        </div>
      ) : form && (
        <>
          {status === 'in_registration' && <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900 md:col-span-2">{tr('Organizacja w trakcie rejestracji: wpisz numery, które już macie – resztę uzupełnisz później. Część naborów wymaga minimalnego okresu działania; możecie też aplikować przez organizację-patrona.', 'Organisation being registered: enter the numbers you already have and add the rest later. Some calls require a minimum operating period; you can also apply through a host organisation.')}</p>}
          {fields.map((f) => <IdentifierInput key={f.def.id} p={p} f={f} onChange={onChange} />)}
          <Field label={tr('Data rejestracji / założenia', 'Date of registration / founding')} hint={tr('Niektóre nabory wymagają np. roku działalności.', 'Some calls require e.g. one year of activity.')}>
            <Input type="date" value={p.foundedOn ?? ''} onChange={(e) => onChange({ ...p, foundedOn: e.target.value })} />
          </Field>
          {status === 'in_registration' && <div className="md:col-span-2"><SponsorFields p={p} onChange={onChange} /></div>}
        </>
      )}

      {form && euFields.length > 0 && (
        <details className="rounded-xl border border-navy-100 p-4 md:col-span-2">
          <summary className="cursor-pointer text-sm font-medium text-navy">{tr('Numery programów UE (PIC, OID) – jeśli macie', 'EU programme numbers (PIC, OID) – if you have them')}</summary>
          <div className="mt-3 grid gap-4 md:grid-cols-2">{euFields.map((f) => <IdentifierInput key={f.def.id} p={p} f={f} onChange={onChange} />)}</div>
        </details>
      )}
      {cfg && !cfg.verified && <p className="text-xs text-navy-400 md:col-span-2">{tr('Opis form prawnych i numerów dla tego kraju pochodzi z opracowania ImpactBridge i czeka na potwierdzenie w oficjalnych źródłach – w razie wątpliwości sprawdź w rejestrze.', 'The legal forms and numbers for this country come from ImpactBridge’s own compilation and are awaiting confirmation in official sources – if in doubt, check the register.')}</p>}
    </>
  )
}

function IdentifierInput({ p, f, onChange }: { p: OrgProfile; f: ReturnType<typeof identifierFields>[number]; onChange: (n: OrgProfile) => void }) {
  const value = getIdentifier(p, f.def)
  const v = validateIdentifier(f.def, value)
  const auth = countryConfig(f.def.country)?.authorities.find((a) => a.id === f.def.authority)
  const r = REQ[f.requirement]
  const inputId = `id-${f.def.id}`
  return (
    <div>
      <label htmlFor={inputId} className="flex flex-wrap items-center gap-2 text-sm font-medium text-navy">
        {identifierLabel(f.def)}
        <Badge tone={r.tone}>{tr(r.pl, r.en)}</Badge>
        <span className="group relative inline-flex"><HelpCircle className="h-4 w-4 text-navy-400" aria-hidden="true" /><span className="sr-only">{tr(f.def.wherePl, f.def.whereEn)}</span>
          <span role="tooltip" className="pointer-events-none absolute left-5 top-0 z-20 hidden w-64 rounded-lg bg-navy px-3 py-2 text-xs font-normal text-white group-hover:block">{tr(f.def.wherePl, f.def.whereEn)}</span></span>
      </label>
      {f.def.local !== f.def.en && <p className="text-xs text-navy-400">{f.def.local}</p>}
      <Input id={inputId} className="mt-1.5" value={value} onChange={(e) => onChange(setIdentifier(p, f.def, e.target.value))} placeholder={f.def.example} aria-describedby={`${inputId}-hint`} />
      <p id={`${inputId}-hint`} className="mt-1 text-xs text-navy-500">
        {tr('Format', 'Format')}: {tr(f.def.formatPl, f.def.formatEn)} · {tr('np.', 'e.g.')} {f.def.example}
        {f.condition ? <> · {f.condition}</> : null}
        {auth?.searchUrl && <> · <a href={auth.searchUrl} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-0.5 text-teal-700 underline">{tr('wyszukiwarka rejestru', 'register search')}<ExternalLink className="h-3 w-3" aria-hidden="true" /></a></>}
      </p>
      {v.message && <p className={cn('mt-1 flex items-start gap-1 text-xs', v.status === 'ok' ? 'text-teal-700' : 'text-amber-800')} role="status">{v.status === 'ok' ? <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" /> : <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />}{v.message}</p>}
    </div>
  )
}

function SponsorFields({ p, onChange }: { p: OrgProfile; onChange: (n: OrgProfile) => void }) {
  const s = p.fiscalSponsor ?? { name: '', country: profileCountry(p) }
  const set = (patch: Partial<typeof s>) => onChange({ ...p, fiscalSponsor: { ...s, ...patch } })
  return (
    <div className="grid gap-3 md:grid-cols-2">
      <p className="text-sm font-medium text-navy md:col-span-2">{tr('Organizacja-patron (jeśli aplikujecie przez inną organizację)', 'Host organisation / fiscal sponsor (if you apply through another organisation)')}</p>
      <Field label={tr('Nazwa organizacji-patrona', 'Host organisation name')}><Input value={s.name} onChange={(e) => set({ name: e.target.value })} /></Field>
      <Field label={tr('Numer rejestrowy patrona', 'Host organisation registration number')}><Input value={s.registrationId ?? ''} onChange={(e) => set({ registrationId: e.target.value })} /></Field>
    </div>
  )
}
