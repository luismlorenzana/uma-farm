import { parseLanternwellEdition, playableScripts, type LanternwellEdition } from './campaign'
import { homeBirthday } from './home-schedule'
import { homeDateScenes, homeStoryScenes } from './home-story'
import { dateScope } from './social'

export const LANTERNWELL_RELEASE_FILE = 'release.json'
export const LANTERNWELL_REHEARSAL_RELEASE_FILE = 'rehearsal-release.json'
export const LANTERNWELL_BOOK_PATH = /^book\.[a-f0-9]{64}\.json$/
export const LANTERNWELL_LEGACY_COMMAND_VERSION = 1
export const LANTERNWELL_COMMAND_VERSION = 2
export const LANTERNWELL_HOME_STORY_COMMAND_VERSION = 3

export type LanternwellKind = LanternwellEdition['source']
export interface LanternwellScope { kind: LanternwellKind; profile: string }
export interface LanternwellPin { release: string; commands: number }
export interface LanternwellManifest extends LanternwellScope, LanternwellPin {
  version: 1
  bytes: number
}

export const LANTERNWELL_AUTHORED_COMMAND_VERSION = 4
export const LANTERNWELL_ROUTE_COMMAND_VERSION = 5
export const LANTERNWELL_SEQUENCE_COMMAND_VERSION = 6
export const LANTERNWELL_HOUSEHOLD_COMMAND_VERSION = 7
export const LANTERNWELL_LIFECYCLE_COMMAND_VERSION = 8
export const LANTERNWELL_ENDING_COMMAND_VERSION = 9
export const LANTERNWELL_DAILY_COMMAND_VERSION = 10

export function lanternwellCommandsFor(edition: LanternwellEdition): number {
  const campaign = edition.campaign
  if (campaign?.dates?.some(date => date.daily) || campaign?.scripts.some(script => script.heroineOpening)) return LANTERNWELL_DAILY_COMMAND_VERSION
  if (campaign?.homeStories?.some(story => story.lifecycle?.ending)) return LANTERNWELL_ENDING_COMMAND_VERSION
  if (campaign?.homeStories?.some(story => story.lifecycle)) return LANTERNWELL_LIFECYCLE_COMMAND_VERSION
  if (campaign?.households) return LANTERNWELL_HOUSEHOLD_COMMAND_VERSION
  const scenes = [...(campaign?.homeStories?.flatMap(homeStoryScenes) ?? []),
    ...(campaign?.dates?.flatMap(date => date.story ? homeDateScenes(date.story) : []) ?? [])]
  const farmAreas = new Set(edition.areas.filter(area => area.kind === 'farms').map(area => area.id))
  const farmPlaces = new Set(edition.places.filter(place => farmAreas.has(place.area)).map(place => place.id))
  if (campaign?.memories || campaign?.homeStories?.some(story => story.venueScope === 'home') || scenes.some(scene => scene.next || scene.choices?.some(choice => choice.scene.choices)) ||
    campaign?.scripts.some(script => script.homeThread || script.nodes.some(node => node.kind === 'condition' ||
      (node.kind === 'encounter' && node.arena === 'surface' && farmPlaces.has(node.place)) ||
      (node.kind === 'choice' && node.options.some(option => option.flag)) ||
      (node.kind === 'scene' && node.lines.some(line => line.cue || line.speakerLabel))))) return LANTERNWELL_SEQUENCE_COMMAND_VERSION
  if (campaign?.dates?.some(date => date.id !== undefined) || campaign?.scripts.some(script => script.sceneEntry ||
    script.nodes.some(node => node.kind === 'encounter' && node.arena === 'surface'))) return LANTERNWELL_ROUTE_COMMAND_VERSION
  if (campaign?.opening || campaign?.homeStories?.some(story => homeStoryScenes(story).some(scene => scene.choices) || story.date?.labels ||
      (story.date && (!story.date.nextDay || story.date.stay.place !== story.date.invitation.place ||
        story.date.decline.place !== story.date.invitation.place))) ||
      campaign?.scripts.some(script => script.nodes.some(node => (node.kind === 'scene' && node.place) ||
        (node.kind === 'ending' && node.text === undefined)))) return LANTERNWELL_AUTHORED_COMMAND_VERSION
  return campaign?.homeStories ? LANTERNWELL_HOME_STORY_COMMAND_VERSION : LANTERNWELL_COMMAND_VERSION
}

const digest = /^[a-f0-9]{64}$/
export const lanternwellBookPath = (release: string) => 'book.' + release + '.json'

// Keep object key ordering identical to the deployed v1 journal address.
export function canonicalLanternwell(value: unknown): string {
  return JSON.stringify(value, (_key, item: unknown) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return item
    const record = item as Record<string, unknown>
    return Object.fromEntries(Object.keys(record).sort().map(key => [key, record[key]]))
  })
}

export function parseLanternwellPin(value: unknown): LanternwellPin {
  const pin = value as Partial<LanternwellPin> | null
  if (typeof pin?.release !== 'string' || !digest.test(pin.release)) throw new Error('Invalid Lanternwell release digest.')
  if (pin.commands !== LANTERNWELL_LEGACY_COMMAND_VERSION && pin.commands !== LANTERNWELL_COMMAND_VERSION &&
    pin.commands !== LANTERNWELL_HOME_STORY_COMMAND_VERSION && pin.commands !== LANTERNWELL_AUTHORED_COMMAND_VERSION &&
    pin.commands !== LANTERNWELL_ROUTE_COMMAND_VERSION && pin.commands !== LANTERNWELL_SEQUENCE_COMMAND_VERSION &&
    pin.commands !== LANTERNWELL_HOUSEHOLD_COMMAND_VERSION && pin.commands !== LANTERNWELL_LIFECYCLE_COMMAND_VERSION &&
    pin.commands !== LANTERNWELL_ENDING_COMMAND_VERSION && pin.commands !== LANTERNWELL_DAILY_COMMAND_VERSION) throw new Error('This Lanternwell release needs a different game build.')
  return { release: pin.release, commands: pin.commands }
}

export function parseLanternwellManifest(value: unknown): LanternwellManifest {
  const row = value as Partial<LanternwellManifest> | null
  if (row?.version !== 1) throw new Error('Unsupported Lanternwell release manifest.')
  const pin = parseLanternwellPin(row)
  if (row.kind !== 'accepted' && row.kind !== 'rehearsal' && row.kind !== 'draft') throw new Error('Invalid Lanternwell release kind.')
  if (typeof row.profile !== 'string' || row.profile.length > 64 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(row.profile)) {
    throw new Error('Invalid Lanternwell release profile.')
  }
  if (typeof row.bytes !== 'number' || !Number.isSafeInteger(row.bytes) || row.bytes < 1) throw new Error('Invalid Lanternwell release byte count.')
  return { version: 1, kind: row.kind, profile: row.profile, bytes: row.bytes, ...pin }
}

export function requireCanonEdition(edition: LanternwellEdition): void {
  const campaign = edition.campaign
  if (edition.source !== 'accepted' || !campaign?.opening?.length) {
    throw new Error('The Lantern House opening is unavailable.')
  }
  if (campaign.homeStories?.some(story => !campaign.homeSchedules?.some(row => row.actor === story.actor))) {
    throw new Error('The Lanternwell Home schedules are unavailable.')
  }
}

export function parseLanternwellBook(text: string, kind?: LanternwellKind, commands?: number): LanternwellEdition {
  const edition = parseLanternwellEdition(JSON.parse(text))
  if (kind && edition.source !== kind) throw new Error('Lanternwell book and profile kinds disagree.')
  if (!edition.campaign) throw new Error('Lanternwell release has no playable campaign.')
  if (edition.campaign.homeStories && commands !== undefined && commands < LANTERNWELL_HOME_STORY_COMMAND_VERSION) {
    throw new Error('Authored Home scenes require Lanternwell command version 3.')
  }
  const required = lanternwellCommandsFor(edition)
  if (commands !== undefined && required >= LANTERNWELL_AUTHORED_COMMAND_VERSION && commands < required) {
    throw new Error('The authored sequence requires Lanternwell command version ' + required + '.')
  }
  if (canonicalLanternwell(edition) !== text) throw new Error('Lanternwell book differs from its canonical projection.')
  return edition
}

type Compatibility = { kind: 'compatible' } | { kind: 'incompatible'; reason: string }

/** The first supported upgrade preserves every published key and its definition. */
export function lanternwellCompatibility(previous: LanternwellEdition, candidate: LanternwellEdition): Compatibility {
  if (previous.source !== candidate.source) return { kind: 'incompatible', reason: 'Edition kind changed.' }
  if (previous.campaign?.opening && canonicalLanternwell(previous.campaign.opening) !== canonicalLanternwell(candidate.campaign?.opening)) {
    return { kind: 'incompatible', reason: 'Home opening changed.' }
  }
  const groups = [
    ['area', previous.areas, candidate.areas], ['place', previous.places, candidate.places],
    ['actor', previous.people, candidate.people], ['team', previous.teams, candidate.teams],
    ['chapter', previous.chapters, candidate.chapters],
    ['script', [...playableScripts(previous).values()], [...playableScripts(candidate).values()]],
    ['perk', previous.campaign?.perks ?? [], candidate.campaign?.perks ?? []],
    ['Home schedule', previous.campaign?.homeSchedules ?? [], candidate.campaign?.homeSchedules ?? []],
    ['Home household', previous.campaign?.households ?? [], candidate.campaign?.households ?? []],
  ] as const
  const identify = (entry: typeof groups[number][1][number]) =>
    'id' in entry ? entry.id : 'chapter' in entry ? entry.chapter : 'actor' in entry ? entry.actor : entry.number
  for (const [group, before, after] of groups) {
    const definitions = new Map<string | number, string>()
    for (const entry of after) definitions.set(identify(entry), canonicalLanternwell(entry))
    for (const entry of before) {
      const id = identify(entry)
      if (definitions.get(id) !== canonicalLanternwell(entry)) return { kind: 'incompatible', reason: group + ' ' + id + ' changed.' }
    }
  }
  const stories = new Map(candidate.campaign?.homeStories?.map(row => [row.actor, row]))
  for (const { lifecycle, ...story } of previous.campaign?.homeStories ?? []) {
    const next = stories.get(story.actor)
    if (!next) return { kind: 'incompatible', reason: 'Home story ' + story.actor + ' was removed.' }
    const { lifecycle: additions, ...base } = next
    if (canonicalLanternwell(story) !== canonicalLanternwell(base) || Object.entries(lifecycle ?? {}).some(([event, scene]) =>
      canonicalLanternwell(scene) !== canonicalLanternwell(additions?.[event as keyof NonNullable<typeof lifecycle>]))) {
      return { kind: 'incompatible', reason: 'Home story ' + story.actor + ' changed.' }
    }
  }
  if (previous.people.length !== candidate.people.length && previous.people.some(person =>
    homeBirthday(previous, person.id) !== homeBirthday(candidate, person.id))) {
    return { kind: 'incompatible', reason: 'A Home birthday moved.' }
  }
  const memories = new Set(candidate.campaign?.memories?.map(memory => canonicalLanternwell(memory)))
  if (previous.campaign?.memories?.some(memory => !memories.has(canonicalLanternwell(memory)))) {
    return { kind: 'incompatible', reason: 'A Home memory changed.' }
  }
  const dates = new Map(candidate.campaign?.dates?.map(date => [dateScope(date), date]))
  for (const { daily, ...date } of previous.campaign?.dates ?? []) {
    const scope = dateScope(date)
    const next = dates.get(scope)
    if (!next) return { kind: 'incompatible', reason: 'date ' + scope + ' was removed.' }
    const { daily: window, ...definition } = next
    if ((daily !== undefined && daily !== window) || canonicalLanternwell(definition) !== canonicalLanternwell(date)) {
      return { kind: 'incompatible', reason: 'date ' + scope + ' changed.' }
    }
  }
  return { kind: 'compatible' }
}
