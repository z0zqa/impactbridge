import fs from 'node:fs'
import path from 'node:path'
import { setKbLoader } from '../search'

/** W testach baza wiedzy jest czytana z plików w public/knowledge. */
export function useFsKnowledge() {
  setKbLoader(async (p) => JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'public/knowledge', p), 'utf8')))
}
