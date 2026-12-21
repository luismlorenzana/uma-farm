import type { LanternwellCatalog } from './catalog'
import type { HomeDateScript } from './social'

export type HomeSpeaker = { actor: string; expression?: string } | { label: string }

export interface HomeScene {
  id: string
  place: string
  lines: string[]
  speakers?: (HomeSpeaker | null)[]
  next?: HomeScene
  choices?: { id: string; label: string; scene: HomeScene; grantsCourtship?: boolean }[]
}

export interface HomeStory {
  actor: string
  venueScope?: 'home'
  first: HomeScene
  visits: HomeScene[]
  courtship?: HomeScene
  participation?: { invite: HomeScene; gathering: HomeScene }
  date?: HomeDateStory
  lifecycle?: { proposal?: HomeScene; wedding?: HomeScene; movingIn?: HomeScene; ending?: HomeScene }
}

export interface HomeDateStory {
  invitation: HomeScene
  stay: HomeScene
  decline: HomeScene
  nextDay?: { stay: HomeScene; decline: HomeScene }
  labels?: { stay: string; decline: string }
}

export const LANTERNWELL_OPENING_ACTOR = 'home-opening'

export interface HomeMemory {
  actor: string
  track: 'friendship' | 'romance' | 'spouse' | 'wedding-night'
  rank: number
  scene: HomeScene
}

export const HOME_NIGHT_KINDS = ['regular', 'birthday', 'anniversary'] as const
export interface HomeHousehold {
  actor: string
  invite: HomeScene
  nights: { kind: typeof HOME_NIGHT_KINDS[number]; number: number; night: HomeScene; morning: HomeScene }[]
}

export function homeSceneTree(scene: HomeScene): HomeScene[] {
  return [scene, ...(scene.next ? homeSceneTree(scene.next) : []),
    ...(scene.choices?.flatMap(choice => homeSceneTree(choice.scene)) ?? [])]
}

const withChoices = (scenes: HomeScene[]) => scenes.flatMap(homeSceneTree)

export const homeDateScenes = (date: HomeDateStory) => withChoices([
  date.invitation, date.stay, date.decline, ...(date.nextDay ? [date.nextDay.stay, date.nextDay.decline] : []),
])

export const homeHouseholdScenes = (household: HomeHousehold) =>
  withChoices([household.invite, ...household.nights.flatMap(row => [row.night, row.morning])])

export const homeStoryScenes = (story: HomeStory) => [
  ...withChoices([
    story.first, ...story.visits, ...(story.courtship ? [story.courtship] : []),
    ...(story.participation ? [story.participation.invite, story.participation.gathering] : []),
    ...Object.values(story.lifecycle ?? {}),
  ]),
  ...(story.date ? homeDateScenes(story.date) : []),
]

const invalid = (part: string): never => { throw new Error('Invalid Lanternwell Home story: ' + part) }
const record = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : invalid('expected record')
const key = (value: unknown) => typeof value === 'string' && value.length <= 128 &&
  /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) ? value : invalid('invalid stable ID')

const words = (value: unknown, part: string) => typeof value === 'string' && value.trim() && value.length <= 800
  ? value : invalid(part)

function sceneReader(catalog: LanternwellCatalog, seen: Set<string>, validArea: (area: string) => boolean) {
  function scene(value: unknown, allowBranches = true, depth = 0): HomeScene {
    if (depth > 8) invalid('Home sequence is too deep')
    const row = record(value)
    const id = key(row.id), place = key(row.place)
    const area = catalog.places.find(location => location.id === place)?.area
    if (seen.has(id)) invalid('duplicate scene ' + id)
    if (!area || !validArea(area)) invalid(id + ' needs a registered Home venue')
    if (!Array.isArray(row.lines) || !row.lines.length || row.lines.length > 40) invalid(id + ' needs dialogue')
    const lines = (row.lines as unknown[]).map(line => words(line, id + ' contains invalid dialogue'))
    const speakers = row.speakers
    if (speakers !== undefined && (!Array.isArray(speakers) || speakers.length !== lines.length)) invalid(id + ' has invalid speaker cues')
    const cues = (speakers as unknown[] | undefined)?.map(value => {
      if (value === null) return null
      const speaker = record(value)
      if (speaker.actor === undefined) return { label: words(speaker.label, id + ' needs a speaker name') }
      const actor = key(speaker.actor)
      if (!catalog.people.some(person => person.id === actor) || speaker.label !== undefined) invalid(id + ' has an unknown speaker')
      return { actor, ...(speaker.expression !== undefined && { expression: key(speaker.expression) }) }
    })
    const frame = { id, place, lines, ...(cues && { speakers: cues }) }
    seen.add(id)
    if (row.next !== undefined) {
      if (!allowBranches || row.choices !== undefined) invalid(id + ' has an invalid continuation')
      return { ...frame, next: scene(row.next, true, depth + 1) }
    }
    if (row.choices === undefined) return frame
    if (!allowBranches || !Array.isArray(row.choices) || row.choices.length < 2 || row.choices.length > 6) invalid(id + ' has invalid choices')
    const choices = (row.choices as unknown[]).map(value => {
      const choice = record(value)
      const grants = choice.grantsCourtship
      if (grants !== undefined && typeof grants !== 'boolean') invalid(id + ' has an invalid courtship result')
      return { id: key(choice.id), label: words(choice.label, id + ' needs a choice label'), scene: scene(choice.scene, true, depth + 1),
        ...(typeof grants === 'boolean' && { grantsCourtship: grants }) }
    })
    if (new Set(choices.map(choice => choice.id)).size !== choices.length) invalid(id + ' repeats a choice')
    return { ...frame, choices }
  }
  return scene
}

export function parseLanternwellOpening(value: unknown, catalog: LanternwellCatalog): HomeScene[] {
  if (!Array.isArray(value) || !value.length || value.length > 12) return invalid('expected a Home opening sequence')
  const scene = sceneReader(catalog, new Set(), area => catalog.areas.some(row => row.id === area && row.kind === 'house'))
  return value.map(item => scene(item, false))
}

function readDateStory(value: unknown, place: string, scene: ReturnType<typeof sceneReader>): HomeDateStory {
  const row = record(value)
  const invitation = scene(row.invitation)
  if (invitation.place !== place) invalid(invitation.id + ' must use the booked date venue')
  const nextDay = row.nextDay === undefined ? undefined : record(row.nextDay)
  const labels = row.labels === undefined ? undefined : record(row.labels)
  return { invitation, stay: scene(row.stay), decline: scene(row.decline),
    ...(nextDay && { nextDay: { stay: scene(nextDay.stay), decline: scene(nextDay.decline) } }),
    ...(labels && { labels: { stay: words(labels.stay, 'missing stay label'), decline: words(labels.decline, 'missing decline label') } }) }
}

export const homeDateArea = (catalog: LanternwellCatalog, area: string, named: boolean) =>
  catalog.areas.some(row => row.id === area && (row.kind === 'house' || row.kind === 'quarter' || (named && row.kind === 'farms')))

export function parseNamedDateStory(value: unknown, catalog: LanternwellCatalog, place: string, seen: Set<string>): HomeDateStory {
  return readDateStory(value, place, sceneReader(catalog, seen, area => homeDateArea(catalog, area, true)))
}

export function parseHomeStories(value: unknown, catalog: LanternwellCatalog, dates: HomeDateScript[],
  scenes = new Set<string>()): HomeStory[] {
  if (!Array.isArray(value) || !value.length || value.length > catalog.people.length) return invalid('expected a nonempty actor list')
  const actors = new Set<string>()
  return value.map(entry => {
    const input = record(entry)
    const actor = key(input.actor)
    const person = catalog.people.find(row => row.id === actor) ?? invalid('unknown actor ' + actor)
    if (actors.has(actor)) invalid('duplicate actor ' + actor)
    actors.add(actor)

    if (input.venueScope !== undefined && input.venueScope !== 'home') invalid('unknown Home venue scope')
    const venueScope = input.venueScope === 'home' ? input.venueScope : undefined
    const scene = sceneReader(catalog, scenes, area => venueScope ? homeDateArea(catalog, area, true) :
      area === person.quarter || catalog.areas.some(item => item.id === area && item.kind === 'house'))

    const first = scene(input.first)
    if (!Array.isArray(input.visits) || !input.visits.length || input.visits.length > 24) invalid(actor + ' needs repeat visits')
    const visits = (input.visits as unknown[]).map(value => scene(value))
    const courtship = input.courtship === undefined ? undefined : scene(input.courtship)
    if (courtship && !person.romance) invalid(actor + ' is ineligible for courtship')
    let participation: HomeStory['participation']
    if (input.participation !== undefined) {
      const row = record(input.participation)
      participation = { invite: scene(row.invite), gathering: scene(row.gathering) }
      if (!catalog.places.some(place => place.id === participation?.gathering.place && place.area === 'lantern-house')) {
        invalid('participation gathering must use Lantern House')
      }
    }
    let date: HomeStory['date']
    if (input.date !== undefined) {
      const booking = dates.find(row => row.actor === actor && row.id === undefined) ?? invalid(actor + ' needs a booked date definition')
      if (!courtship) invalid(actor + ' needs courtship for an authored date')
      date = readDateStory(input.date, booking.place, scene)
    }
    let lifecycle: HomeStory['lifecycle']
    if (input.lifecycle !== undefined) {
      const row = record(input.lifecycle)
      const events = ['proposal', 'wedding', 'movingIn', 'ending'] as const
      if (!courtship || !Object.keys(row).length || Object.keys(row).some(field => !events.some(event => event === field))) {
        invalid(actor + ' has invalid relationship scenes')
      }
      lifecycle = Object.fromEntries(events.filter(event => row[event] !== undefined).map(event => [event, scene(row[event])]))
      if (!Object.keys(lifecycle).length || (lifecycle.movingIn && !catalog.places.some(place =>
        place.id === lifecycle?.movingIn?.place && place.area === 'lantern-house'))) invalid(actor + ' has an invalid move-in')
    }
    return { actor, first, visits, ...(venueScope && { venueScope }), ...(courtship && { courtship }),
      ...(participation && { participation }), ...(date && { date }), ...(lifecycle && { lifecycle }) }
  })
}

export function parseHomeHouseholds(value: unknown, catalog: LanternwellCatalog, stories: HomeStory[],
  scenes: Set<string>): HomeHousehold[] {
  if (!Array.isArray(value) || !value.length || value.length > stories.length) return invalid('invalid Home household count')
  const actors = new Set<string>()
  const scene = sceneReader(catalog, scenes, area => homeDateArea(catalog, area, true))
  return value.map(value => {
    const row = record(value)
    const actor = key(row.actor)
    if (actors.has(actor) || !stories.some(story => story.actor === actor && story.courtship)) {
      return invalid('duplicate or ineligible Home household ' + actor)
    }
    actors.add(actor)
    if (!Array.isArray(row.nights) || !row.nights.length || row.nights.length > 30) return invalid('invalid household night count')
    const variants = new Set<string>()
    const nights = row.nights.map(value => {
      const entry = record(value)
      const kind = HOME_NIGHT_KINDS.find(kind => kind === entry.kind)
      const number = entry.number
      if (!kind || typeof number !== 'number' || !Number.isSafeInteger(number) || number < 1) return invalid('invalid household night')
      const identity = kind + '/' + number
      if (variants.has(identity)) return invalid('duplicate household night ' + identity)
      variants.add(identity)
      return { kind, number, night: scene(entry.night, false), morning: scene(entry.morning, false) }
    })
    return { actor, invite: scene(row.invite), nights }
  })
}

export function parseHomeMemories(value: unknown, catalog: LanternwellCatalog, stories: HomeStory[], scenes: Set<string>): HomeMemory[] {
  if (!Array.isArray(value) || value.length > stories.length * 32) return invalid('invalid memory count')
  const entries = new Set<string>()
  const scene = sceneReader(catalog, scenes, area => homeDateArea(catalog, area, true))
  return value.map(value => {
    const row = record(value)
    const actor = key(row.actor)
    const track = row.track
    const rank = row.rank
    if ((track !== 'friendship' && track !== 'romance' && track !== 'spouse' && track !== 'wedding-night') ||
        typeof rank !== 'number' || !Number.isInteger(rank) || rank < 1 || rank > (track === 'wedding-night' ? 1 : track === 'spouse' ? 5 : 10)) {
      return invalid('invalid Home memory track or rank')
    }
    const story = stories.find(story => story.actor === actor)
    if (!story || (track !== 'friendship' && !story.courtship)) invalid(actor + ' is ineligible for the Home memory')
    const scope = actor + '/' + track + '/' + rank
    if (entries.has(scope)) invalid('duplicate Home memory ' + scope)
    entries.add(scope)
    return { actor, track, rank, scene: scene(row.scene) }
  })
}
