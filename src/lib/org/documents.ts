/**
 * DOKUMENTY ORGANIZACJI (organisation_documents)
 * Pliki trzymamy lokalnie (IndexedDB – lib/files), w profilu tylko metadane z rodzajem, krajem i formą prawną.
 * Z treści dokumentu proponujemy numery do profilu – wyłącznie jako SUGESTIE do zatwierdzenia przez użytkownika.
 */
import { tr } from '@/lib/edition'
import { countryConfig } from './config'
import { normalizeIdentifier, validateIdentifier } from './profile-fields'

export type DocumentKind = 'registration_certificate' | 'statutes' | 'tax_confirmation' | 'vat_registration' | 'financial_statement' | 'annual_report' | 'representation_proof' | 'bank_confirmation' | 'charitable_status' | 'other'

export const DOCUMENT_KINDS: { id: DocumentKind; pl: string; en: string; hintPl: string; hintEn: string }[] = [
  { id: 'registration_certificate', pl: 'Odpis / zaświadczenie z rejestru', en: 'Registration certificate / register extract', hintPl: 'np. odpis KRS, wyciąg z Vereinsregister, récépissé RNA', hintEn: 'e.g. KRS extract, Vereinsregister extract, RNA receipt' },
  { id: 'statutes', pl: 'Statut / umowa', en: 'Statutes / articles of association', hintPl: 'aktualna wersja', hintEn: 'current version' },
  { id: 'tax_confirmation', pl: 'Potwierdzenie numeru podatkowego', en: 'Tax number confirmation', hintPl: 'np. NIP, Steuernummer, SIREN', hintEn: 'e.g. NIP, Steuernummer, SIREN' },
  { id: 'vat_registration', pl: 'Potwierdzenie rejestracji VAT', en: 'VAT registration document', hintPl: 'tylko jeśli organizacja jest podatnikiem VAT', hintEn: 'only if the organisation is VAT-registered' },
  { id: 'financial_statement', pl: 'Sprawozdanie finansowe', en: 'Financial statements', hintPl: 'ostatni zamknięty rok', hintEn: 'last closed year' },
  { id: 'annual_report', pl: 'Sprawozdanie z działalności', en: 'Annual activity report', hintPl: 'ostatni rok', hintEn: 'last year' },
  { id: 'representation_proof', pl: 'Dokument o reprezentacji', en: 'Proof of legal representation', hintPl: 'np. uchwała, pełnomocnictwo', hintEn: 'e.g. board resolution, power of attorney' },
  { id: 'bank_confirmation', pl: 'Potwierdzenie rachunku bankowego', en: 'Bank account confirmation', hintPl: 'zaświadczenie z banku', hintEn: 'bank letter' },
  { id: 'charitable_status', pl: 'Status pożytku publicznego / charytatywny', en: 'Charitable / public-benefit status', hintPl: 'np. OPP, Freistellungsbescheid, ANBI, RCN', hintEn: 'e.g. Freistellungsbescheid, ANBI, RCN, Polish OPP' },
  { id: 'other', pl: 'Inny dokument', en: 'Other document', hintPl: '', hintEn: '' },
]
export const documentKindLabel = (k: DocumentKind) => { const d = DOCUMENT_KINDS.find((x) => x.id === k)!; return tr(d.pl, d.en) }

export interface OrgDocument {
  id: string
  /** identyfikator pliku w lokalnym magazynie (lib/files) */
  fileId: string
  name: string
  kind: DocumentKind
  country: string
  legalForm?: string
  addedAt: string
  /** data wystawienia / ważności – jeśli użytkownik ją podał */
  issuedOn?: string
}

/** Skróty, pod którymi numery pojawiają się w dokumentach (do rozpoznawania; nie do walidacji). */
const ALIASES: Record<string, string[]> = {
  pl_krs: ['KRS'], pl_nip: ['NIP'], pl_regon: ['REGON'], de_vr: ['VR', 'Vereinsregister'], de_ustid: ['USt-IdNr', 'USt-ID', 'Umsatzsteuer-Identifikationsnummer'], de_stnr: ['Steuernummer', 'St.-Nr'],
  at_zvr: ['ZVR', 'ZVR-Zahl'], at_uid: ['UID'], fr_rna: ['RNA', 'N° RNA'], fr_siren: ['SIREN'], fr_siret: ['SIRET'], be_kbo: ['KBO', 'BCE', 'ondernemingsnummer', 'numéro d’entreprise', "numéro d'entreprise"],
  nl_kvk: ['KVK', 'KvK-nummer'], nl_rsin: ['RSIN'], dk_cvr: ['CVR'], cz_ico: ['IČO', 'IČ'], cz_dic: ['DIČ'], sk_ico: ['IČO'], sk_dic: ['DIČ'], hr_oib: ['OIB'], bg_eik: ['ЕИК', 'EIK', 'UIC', 'БУЛСТАТ'],
  fi_ytunnus: ['Y-tunnus', 'Business ID'], ee_reg: ['registrikood', 'Registry code'], lv_reg: ['reģistrācijas numurs', 'Reg. Nr', 'registration number'], lt_kodas: ['juridinio asmens kodas', 'įmonės kodas'],
  ie_cro: ['CRO'], ie_rcn: ['RCN', 'Registered Charity Number'], ie_chy: ['CHY'], it_cf: ['codice fiscale', 'C.F.'], it_piva: ['partita IVA', 'P.IVA'], pt_nipc: ['NIPC', 'NIF'], es_nif: ['NIF', 'CIF'],
  ro_cif: ['CIF', 'CUI'], gr_afm: ['ΑΦΜ', 'AFM'], se_orgnr: ['organisationsnummer', 'org.nr', 'org nr'], si_davcna: ['davčna številka'], hu_adoszam: ['adószám'], lu_rcs: ['RCS'], mt_vo: ['VO'], cy_he: ['HE'],
  eu_pic: ['PIC'], eu_oid: ['OID'],
}
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

export interface IdentifierSuggestion { identifierId: string; value: string; snippet: string; valid: boolean }

/**
 * Szuka w tekście dokumentu numerów z konfiguracji kraju organizacji: nazwa identyfikatora, a po niej wartość zgodna z formatem.
 * Zwraca propozycje do zatwierdzenia (nigdy nie zapisuje ich sama).
 */
export function suggestIdentifiers(text: string, country: string): IdentifierSuggestion[] {
  const cfg = countryConfig(country)
  if (!cfg || !text) return []
  const out: IdentifierSuggestion[] = []
  for (const def of cfg.identifiers) {
    const names = ALIASES[def.id] ?? []
    if (!names.length || !def.pattern) continue
    for (const n of names) {
      const re = new RegExp(`(?:^|[^\\p{L}])${esc(n)}(?![\\p{L}])[^\\p{L}\\d]{0,6}((?:[A-Z]{1,3}[\\s/]?)?\\d(?:[\\d./-]|\\s(?=\\d)){3,20}[A-Z]?)`, 'giu')
      for (const m of text.matchAll(re)) {
        const tok = m[1].replace(/[./-]+$/, '')
        const raw = def.id === 'de_vr' && !/^VR/i.test(tok) ? `VR ${tok}` : tok
        const v = normalizeIdentifier(def, raw)
        if (!def.pattern.test(v) || out.some((o) => o.identifierId === def.id && o.value === v)) continue
        const at = m.index ?? 0
        out.push({ identifierId: def.id, value: v, snippet: text.slice(Math.max(0, at - 20), at + m[0].length + 20).replace(/\s+/g, ' ').trim(), valid: validateIdentifier(def, v).status === 'ok' })
      }
    }
  }
  return out
}
