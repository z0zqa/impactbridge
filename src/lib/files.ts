/**
 * Pliki załączników przechowywane lokalnie w przeglądarce (IndexedDB).
 * Plik w magazynie ≠ dokument zweryfikowany: status weryfikacji ustala użytkownik.
 */
export interface StoredFileMeta { id: string; name: string; size: number; type: string; addedAt: string }

const DB = 'impactbridge-files'
const STORE = 'files'

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('Przeglądarka nie obsługuje lokalnego magazynu plików.'))
    const req = indexedDB.open(DB, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' })
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return open().then((db) => new Promise<T>((resolve, reject) => {
    const r = fn(db.transaction(STORE, mode).objectStore(STORE))
    r.onsuccess = () => resolve(r.result)
    r.onerror = () => reject(r.error)
  }))
}

export async function saveFile(file: File): Promise<StoredFileMeta> {
  const meta: StoredFileMeta = { id: `f_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`, name: file.name, size: file.size, type: file.type, addedAt: new Date().toISOString() }
  await tx('readwrite', (s) => s.put({ ...meta, blob: file }))
  return meta
}

export async function getFile(id: string): Promise<(StoredFileMeta & { blob: Blob }) | undefined> {
  return tx('readonly', (s) => s.get(id) as IDBRequest<(StoredFileMeta & { blob: Blob }) | undefined>)
}

export async function deleteFile(id: string) {
  await tx('readwrite', (s) => s.delete(id))
}

export async function listFiles(ids: string[]): Promise<StoredFileMeta[]> {
  const out: StoredFileMeta[] = []
  for (const id of ids) {
    try { const f = await getFile(id); if (f) out.push({ id: f.id, name: f.name, size: f.size, type: f.type, addedAt: f.addedAt }) } catch { /* brak magazynu */ }
  }
  return out
}

/**
 * Proste wyodrębnianie danych z plików tekstowych (KRS, NIP, REGON, e-mail) – propozycje do przeniesienia
 * do profilu. PDF/DOCX wymagają serwera AI (zadanie „classify-document”).
 */
export async function extractIdentifiers(file: Blob): Promise<{ krs?: string; nip?: string; regon?: string } | null> {
  if (!/^text\//.test(file.type) && !/\.(txt|csv|md)$/i.test((file as File).name ?? '')) return null
  const t = await file.text()
  const krs = t.match(/KRS[:\s]*(\d{10})/i)?.[1]
  const nip = t.match(/NIP[:\s]*([\d-]{10,13})/i)?.[1]?.replace(/-/g, '')
  const regon = t.match(/REGON[:\s]*(\d{9}|\d{14})/i)?.[1]
  return krs || nip || regon ? { krs, nip, regon } : {}
}
