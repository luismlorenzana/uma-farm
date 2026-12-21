import { canonicalLanternwell, createRehearsal, LANTERNWELL_LEGACY_COMMAND_VERSION, parseLanternwellBook, parseLanternwellEdition,
  parseLanternwellPin, type LanternwellEdition, type LanternwellPin, type LanternwellScope } from '@farm/domain'

export interface VerifiedBook {
  pin: LanternwellPin
  text: string
  edition: LanternwellEdition
}

export type ReleaseChoice = LanternwellScope & { book: VerifiedBook }

async function digest(bytes: Uint8Array<ArrayBuffer>) {
  const hash = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('')
}

export async function verifyBook(pin: LanternwellPin, text: string, kind: LanternwellScope['kind'], size?: number): Promise<VerifiedBook> {
  const recorded = parseLanternwellPin(pin)
  const bytes = new TextEncoder().encode(text)
  if ((size !== undefined && bytes.length !== size) || await digest(bytes) !== pin.release) {
    throw new Error('Lanternwell book checksum mismatch.')
  }
  return { pin: recorded, text, edition: parseLanternwellBook(text, kind, recorded.commands) }
}

export async function legacyBook(value: unknown): Promise<ReleaseChoice | undefined> {
  let edition = parseLanternwellEdition(value)
  if (!edition.campaign && edition.source !== 'accepted') {
    const scripts = createRehearsal(edition)
    const missing = edition.chapters.find(chapter => !scripts.has(chapter.id))
    if (missing) throw new Error('Lanternwell rehearsal cannot open chapter ' + missing.id + '.')
    if (scripts.size) edition = { ...edition, campaign: { version: 1, scripts: [...scripts.values()] } }
  }
  if (!edition.campaign) return
  const text = canonicalLanternwell(edition)
  const pin = { release: await digest(new TextEncoder().encode(text)), commands: LANTERNWELL_LEGACY_COMMAND_VERSION }
  return { kind: edition.source, profile: edition.source, book: await verifyBook(pin, text, edition.source) }
}

/** Fresh canon play starts from a selected, authored Lantern House opening. */
export function requireCanonBook(book: VerifiedBook) {
  const campaign = book.edition.campaign
  if (book.edition.source !== 'accepted' || !campaign?.opening?.length) {
    throw new Error('The Lantern House opening is unavailable.')
  }
  if (campaign.homeStories?.some(story => !campaign.homeSchedules?.some(row => row.actor === story.actor))) {
    throw new Error('The Lanternwell Home schedules are unavailable.')
  }
  return book
}
