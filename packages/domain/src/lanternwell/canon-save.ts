import type { LanternwellCommand } from './play'
import { lanternwellReturnPath } from './play'
import { parseLanternwellPin, type LanternwellPin } from './release'

export const MAYOR_PRONOUNS = ['they', 'she', 'he'] as const
export type MayorPronoun = typeof MAYOR_PRONOUNS[number]
export interface MayorIdentity { name: string; pronouns: MayorPronoun }

export function mayorIdentity(input: unknown): MayorIdentity {
  const row = input as Partial<MayorIdentity> | null
  const name = typeof row?.name === 'string' ? row.name.trim().normalize('NFC') : ''
  if (!name || [...name].length > 32 || /[\p{Cc}\p{Cf}]/u.test(name)) throw new Error('Enter a name of 1 to 32 characters.')
  const pronouns = MAYOR_PRONOUNS.find(value => value === row?.pronouns)
  if (!pronouns) throw new Error('Choose they, she or he.')
  return { name, pronouns }
}

export const CANON_SAVE_PATH = '/api/save/lanternwell-souls'
export const CANON_SAVE_FAMILY = 'lanternwell-canon'

export interface CanonSave {
  version: 1
  family: typeof CANON_SAVE_FAMILY
  owner: string
  identity: MayorIdentity
  pin: LanternwellPin
  commands: LanternwellCommand[]
  location?: string
}

export interface CanonEnvelope { revision: number; save: CanonSave | null }

const commands = new Set<LanternwellCommand['kind']>([
  'start-home-story', 'next-home-story', 'answer-home-story', 'choose-home-date',
  'home-advance', 'book-date', 'cancel-date', 'start-date', 'answer-date', 'spark-visit', 'work', 'crew', 'reserve', 'visit',
  'order', 'followup', 'travel', 'start', 'open-route', 'next', 'skip', 'choose', 'craft', 'deploy', 'enter-front',
  'fight', 'retry', 'advance-front', 'finish',
])

export function parseCanonRevision(value: unknown) {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0 || value === Number.MAX_SAFE_INTEGER) {
    throw new Error('Invalid Lanternwell cloud revision.')
  }
  return value
}

/** Cloud storage validates the envelope. The device verifies the immutable book and replays the journal. */
export function parseCanonSave(value: unknown, owner: string): CanonSave {
  const row = value as Partial<CanonSave> | null
  if (row?.family !== CANON_SAVE_FAMILY || row.version !== 1 || row.owner !== owner) {
    throw new Error('This save belongs to a different account or game.')
  }
  if (!Array.isArray(row.commands) || !row.commands.length ||
      row.commands[0]?.kind !== 'start-home-story' || row.commands[0].actor !== 'home-opening' ||
      row.commands.some(command => !command || typeof command !== 'object' || !commands.has(command.kind))) {
    throw new Error('Invalid Lanternwell command journal.')
  }
  const location = lanternwellReturnPath(row.location)
  if (row.location !== undefined && !location) throw new Error('Invalid Lanternwell save location.')
  return { owner, family: CANON_SAVE_FAMILY, version: 1, pin: parseLanternwellPin(row.pin),
    commands: row.commands, identity: mayorIdentity(row.identity), ...(location && { location }) }
}

export function parseCanonEnvelope(value: unknown, owner: string): CanonEnvelope {
  const row = value as Partial<CanonEnvelope> | null
  const revision = parseCanonRevision(row?.revision)
  if (revision === 0 && row?.save === null) return { revision, save: null }
  if (!revision) throw new Error('Missing Lanternwell cloud revision.')
  return { revision, save: parseCanonSave(row?.save, owner) }
}
