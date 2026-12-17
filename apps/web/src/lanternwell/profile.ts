import Dexie, { type Table } from 'dexie'
import { LANTERNWELL_SAVE_VERSION, newLanternwellPlay, reduceLanternwell,
  type LanternwellCommand, type LanternwellEdition, type LanternwellPlay, type LanternwellRules } from '@farm/domain'

interface JournalRow { id: string; version: number; commands: LanternwellCommand[] }
interface BookRow { id: string; edition: LanternwellEdition }

const database = new Dexie('uma-farm-lanternwell')
database.version(1).stores({ journals: 'id', books: 'id' })
const journals: Table<JournalRow, string> = database.table('journals')
const books: Table<BookRow, string> = database.table('books')

export async function profileId(owner: string, edition: LanternwellEdition) {
  const canonical = JSON.stringify(edition, (_key, value: unknown) => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return value
    const record = value as Record<string, unknown>
    return Object.fromEntries(Object.keys(record).sort().map(key => [key, record[key]]))
  })
  const encoded = new TextEncoder().encode(canonical)
  const hash = await crypto.subtle.digest('SHA-256', encoded)
  return JSON.stringify([owner, Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('')])
}

export async function cachedBook(owner: string) { return (await books.get(owner))?.edition }

export async function keepBook(owner: string, edition: LanternwellEdition) {
  await books.put({ id: owner, edition })
}

export async function readProfile(id: string, rules: LanternwellRules) {
  const row = await journals.get(id)
  assertVersion(row)
  const commands = row?.commands ?? []
  return {
    revision: commands.length,
    play: commands.reduce((play, command) => reduceLanternwell(rules, play, command), newLanternwellPlay(rules)),
  }
}

function assertVersion(row?: JournalRow) {
  if (!row) return
  if (row.version > LANTERNWELL_SAVE_VERSION) throw new Error('This Lanternwell save is from a newer build.')
  if (row.version !== LANTERNWELL_SAVE_VERSION || !Array.isArray(row.commands)) throw new Error('This Lanternwell save could not be read.')
}

export class StaleLanternwell extends Error {
  constructor() { super('Another tab advanced this Lanternwell save. It has been refreshed.') }
}

export async function commitProfile(id: string, revision: number, command: LanternwellCommand,
  play: LanternwellPlay, rules: LanternwellRules) {
  const next = reduceLanternwell(rules, play, command)
  await database.transaction('rw', journals, async () => {
    const row = await journals.get(id)
    assertVersion(row)
    const commands = row?.commands ?? []
    if (commands.length !== revision) throw new StaleLanternwell()
    await journals.put({ id, version: LANTERNWELL_SAVE_VERSION, commands: [...commands, command] })
  })
  return { play: next, revision: revision + 1 }
}
