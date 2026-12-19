import type { LanternwellCatalog } from './catalog'
import type { HomeDateScript } from './social'

export interface HomeScene {
  id: string
  place: string
  lines: string[]
}

export interface HomeStory {
  actor: string
  first: HomeScene
  visits: HomeScene[]
  courtship?: HomeScene
  participation?: { invite: HomeScene; gathering: HomeScene }
  date?: {
    invitation: HomeScene
    stay: HomeScene
    decline: HomeScene
    nextDay: { stay: HomeScene; decline: HomeScene }
  }
}

export const homeStoryScenes = (story: HomeStory) => [
  story.first, ...story.visits, ...(story.courtship ? [story.courtship] : []),
  ...(story.participation ? [story.participation.invite, story.participation.gathering] : []),
  ...(story.date ? [story.date.invitation, story.date.stay, story.date.decline, story.date.nextDay.stay, story.date.nextDay.decline] : []),
]

const invalid = (part: string): never => { throw new Error('Invalid Lanternwell Home story: ' + part) }
const record = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : invalid('expected record')
const key = (value: unknown) => typeof value === 'string' && value.length <= 128 &&
  /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) ? value : invalid('invalid stable ID')

export function parseHomeStories(value: unknown, catalog: LanternwellCatalog, dates: HomeDateScript[]): HomeStory[] {
  if (!Array.isArray(value) || !value.length || value.length > catalog.people.length) return invalid('expected a nonempty actor list')
  const actors = new Set<string>()
  const scenes = new Set<string>()
  return value.map(entry => {
    const input = record(entry)
    const actor = key(input.actor)
    const person = catalog.people.find(row => row.id === actor) ?? invalid('unknown actor ' + actor)
    if (actors.has(actor)) invalid('duplicate actor ' + actor)
    actors.add(actor)

    function scene(value: unknown, venue?: string): HomeScene {
      const row = record(value)
      const id = key(row.id)
      const place = key(row.place)
      const area = catalog.places.find(location => location.id === place)?.area
      if (scenes.has(id)) invalid('duplicate scene ' + id)
      if (!area || (area !== person.quarter && !catalog.areas.some(item => item.id === area && item.kind === 'house'))) {
        invalid(id + ' needs a venue in her Home quarter or Lantern House')
      }
      if (venue !== undefined && venue !== place) invalid(id + ' must use the booked date venue')
      if (!Array.isArray(row.lines) || !row.lines.length || row.lines.length > 40) invalid(id + ' needs dialogue')
      const lines = (row.lines as unknown[]).map(line =>
        typeof line === 'string' && line.trim() && line.length <= 800 ? line : invalid(id + ' contains invalid dialogue'))
      scenes.add(id)
      return { id, place, lines }
    }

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
      const booking = dates.find(row => row.actor === actor) ?? invalid(actor + ' needs a booked date definition')
      if (!courtship) invalid(actor + ' needs courtship for an authored date')
      const row = record(input.date)
      const nextDay = record(row.nextDay)
      date = { invitation: scene(row.invitation, booking.place), stay: scene(row.stay, booking.place),
        decline: scene(row.decline, booking.place), nextDay: { stay: scene(nextDay.stay), decline: scene(nextDay.decline) } }
    }
    return { actor, first, visits, ...(courtship && { courtship }), ...(participation && { participation }), ...(date && { date }) }
  })
}
