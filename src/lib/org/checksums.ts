/**
 * CYFRY KONTROLNE IDENTYFIKATORÓW – tylko algorytmy opisane publicznie przez wydawcę numeru albo normę:
 *  - pl_nip       – NIP: wagi 6,5,7,2,3,4,5,6,7, suma mod 11 = ostatnia cyfra (Ministerstwo Finansów),
 *  - pl_regon     – REGON 9 cyfr: wagi 8,9,2,3,4,5,6,7; 14 cyfr: wagi 2,4,8,5,0,9,7,3,6,1,2,4,8; mod 11, 10 → 0 (GUS),
 *  - luhn         – SIREN/SIRET (INSEE; wyjątek La Poste: SIRET zaczynający się od 356000000 – suma cyfr podzielna przez 5),
 *                   szwedzki organisationsnummer (Skatteverket), włoska Partita IVA / numeryczny codice fiscale (Agenzia delle Entrate),
 *  - iso7064_11_10 – chorwacki OIB (ISO 7064, MOD 11,10),
 *  - be_mod97     – belgijski numer przedsiębiorstwa KBO/BCE: 97 − (8 pierwszych cyfr mod 97) = 2 ostatnie cyfry,
 *  - mod11_dk_cvr – duński CVR: wagi 2,7,6,5,4,3,2,1, suma podzielna przez 11,
 *  - fi_ytunnus   – fiński Y-tunnus: wagi 7,9,10,5,8,4,2; reszta 0 → 0, reszta 1 → numer nieprawidłowy, inaczej 11 − reszta,
 *  - cz_ico       – czeskie/słowackie IČO: wagi 8..2, cyfra kontrolna = (11 − suma mod 11) mod 10,
 *  - pt_nif       – portugalski NIF/NIPC: wagi 9..2, reszta < 2 → 0, inaczej 11 − reszta,
 *  - nl_rsin      – holenderski RSIN („11-proef”): wagi 9..2 i −1 dla ostatniej cyfry, suma podzielna przez 11.
 * Dla pozostałych identyfikatorów sprawdzamy tylko format (jeśli jest udokumentowany) – nie zgadujemy algorytmów.
 * Wynik sumy kontrolnej to OSTRZEŻENIE (literówka?), a nie blokada zapisu i nie „weryfikacja w rejestrze”.
 */
import type { ChecksumId } from './types'

const digits = (s: string) => s.split('').map(Number)

function luhn(s: string) {
  let sum = 0
  const d = digits(s).reverse()
  for (let i = 0; i < d.length; i++) { let x = d[i]; if (i % 2 === 1) { x *= 2; if (x > 9) x -= 9 } sum += x }
  return sum % 10 === 0
}

export const CHECKSUMS: Record<ChecksumId, (v: string) => boolean> = {
  pl_nip: (v) => { if (!/^\d{10}$/.test(v)) return false; const w = [6, 5, 7, 2, 3, 4, 5, 6, 7]; const r = digits(v).slice(0, 9).reduce((a, x, i) => a + x * w[i], 0) % 11; return r !== 10 && r === Number(v[9]) },
  pl_regon: (v) => {
    if (/^\d{9}$/.test(v)) { const w = [8, 9, 2, 3, 4, 5, 6, 7]; const r = digits(v).slice(0, 8).reduce((a, x, i) => a + x * w[i], 0) % 11; return (r === 10 ? 0 : r) === Number(v[8]) }
    if (/^\d{14}$/.test(v)) { const w = [2, 4, 8, 5, 0, 9, 7, 3, 6, 1, 2, 4, 8]; const r = digits(v).slice(0, 13).reduce((a, x, i) => a + x * w[i], 0) % 11; return (r === 10 ? 0 : r) === Number(v[13]) }
    return false
  },
  luhn: (v) => /^\d+$/.test(v) && (v.length === 14 && v.startsWith('356000000') ? digits(v).reduce((a, x) => a + x, 0) % 5 === 0 : luhn(v)),
  iso7064_11_10: (v) => {
    if (!/^\d{11}$/.test(v)) return false
    let p = 10
    for (const x of digits(v).slice(0, 10)) { let s = (x + p) % 10; if (s === 0) s = 10; p = (s * 2) % 11 }
    return (11 - p) % 10 === Number(v[10])
  },
  be_mod97: (v) => /^[01]\d{9}$/.test(v) && 97 - (Number(v.slice(0, 8)) % 97) === Number(v.slice(8)),
  mod11_dk_cvr: (v) => { if (!/^\d{8}$/.test(v)) return false; const w = [2, 7, 6, 5, 4, 3, 2, 1]; return digits(v).reduce((a, x, i) => a + x * w[i], 0) % 11 === 0 },
  fi_ytunnus: (v) => { const m = v.match(/^(\d{7})-?(\d)$/); if (!m) return false; const w = [7, 9, 10, 5, 8, 4, 2]; const r = digits(m[1]).reduce((a, x, i) => a + x * w[i], 0) % 11; if (r === 1) return false; return (r === 0 ? 0 : 11 - r) === Number(m[2]) },
  cz_ico: (v) => { if (!/^\d{8}$/.test(v)) return false; const s = digits(v).slice(0, 7).reduce((a, x, i) => a + x * (8 - i), 0); return (11 - (s % 11)) % 10 === Number(v[7]) },
  it_piva: (v) => /^\d{11}$/.test(v) && luhn(v),
  pt_nif: (v) => { if (!/^\d{9}$/.test(v)) return false; const r = digits(v).slice(0, 8).reduce((a, x, i) => a + x * (9 - i), 0) % 11; return (r < 2 ? 0 : 11 - r) === Number(v[8]) },
  nl_rsin: (v) => { if (!/^\d{9}$/.test(v)) return false; const d = digits(v); const s = d.slice(0, 8).reduce((a, x, i) => a + x * (9 - i), 0) - d[8]; return s % 11 === 0 },
  ee_regcode: () => true,
}
