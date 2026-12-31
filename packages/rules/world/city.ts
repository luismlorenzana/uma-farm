// Running the city (docs/city.md): each quarter's standing, the projects in hand, the four steps they take, and what a finished
// one changes. Pure and seeded: everything comes from the save, the day and the seed, so nothing here rolls a die.
import { QUARTERS, type Quarter } from './index'

/** What a finished project changes (docs/city.md, "What a finished project changes"). Each has three levels. */
export const EFFECTS = ['suppers', 'lamps', 'ways', 'bench', 'camp', 'cheer'] as const
export type Effect = (typeof EFFECTS)[number]
/** What she wants to make or own. Until the pack carries hers, it's dealt from her id. */
export const KINDS = ['kitchen', 'clinic', 'garden', 'workshop', 'shop', 'studio', 'show', 'team'] as const
export type Kind = (typeof KINDS)[number]
export const KIND_EFFECT: Readonly<Record<Kind, Effect>> = { kitchen: 'suppers', clinic: 'lamps', garden: 'ways', workshop: 'bench', shop: 'camp', studio: 'cheer', show: 'cheer', team: 'cheer' }
/** Each quarter's three public works, by rank: the two effects its two ways give. */
export const WORK_EFFECTS: Readonly<Record<Quarter, readonly (readonly [Effect, Effect])[]>> = {
  market: [['suppers', 'camp'], ['camp', 'cheer'], ['suppers', 'bench']],
  hill: [['lamps', 'ways'], ['ways', 'cheer'], ['lamps', 'camp']],
  river: [['ways', 'suppers'], ['suppers', 'lamps'], ['ways', 'cheer']],
  works: [['bench', 'lamps'], ['bench', 'camp'], ['lamps', 'ways']],
  shore: [['cheer', 'camp'], ['cheer', 'suppers'], ['bench', 'cheer']],
}

/** Every number the page names, so tuning is an edit (docs/city.md, "Cheap to change"). */
/** Lantern night, the winter festival (docs/city.md, "Lantern night"): what each light lowered beside yours gives the lantern that
 * night, at most, and the suppers more the city sends down. */
export const LANTERN_NIGHT = { light: 10, most: 30, suppers: 1 } as const
/** The Light the city's lowered lights add to the night, for this many lowered beside yours. */
export const lanternLight = (beside: number): number => Math.min(LANTERN_NIGHT.most, LANTERN_NIGHT.light * Math.max(0, beside))

/** The green belt's agreements (docs/city.md, "The green belt's agreements"): from the second season, the first five days of each
 * are one farm's agreement a day at the desk, in the quarters' order. Given what its crew asks, it costs the budget `ask`, gladdens
 * its quarter, and its cart brings a second good every morning that season. Seasons are Life's thirty days. */
export const BELT = { from: 31, season: 30, days: 5, ask: 6, standing: 1 } as const
/** The season a day is in, counting from 0. */
export const seasonOf = (day: number): number => Math.floor((day - 1) / BELT.season)
/** The farm whose agreement is on the desk today, or none. */
export const beltOn = (day: number): Quarter | undefined => { const at = (day - 1) % BELT.season; return day >= BELT.from && at < BELT.days ? QUARTERS[at] : undefined }
/** The farms whose crews were given what they asked this season: each one's cart brings two. */
export const givenOn = (city: Pick<City, 'belt'> | undefined, day: number): Quarter[] => QUARTERS.filter((quarter) => city?.belt?.[quarter] === seasonOf(day))

export const CITY = {
  standing: { start: 3, most: 10, desk: 1, door: 0, open: 1, lean: 2 },
  /** What each project asks of a seat, and the days of work after its vote. Public works by rank. */
  ask: { works: [3, 5, 7], hers: 4 },
  work: { works: [2, 3, 4], hers: 3 },
  /** Public works in hand that aren't open yet. */
  hand: 3,
  /** The council sits on the first day of each week from the second: days 8, 15, 22 and so on. Five seats, three yeses pass a line,
   * and the contrary two need two more than its ask. */
  council: { from: 8, every: 7, pass: 3, contrary: 2 },
  levels: 3,
  /** What each level of an effect does (docs/city.md). */
  boons: { suppers: 1, lamps: 4, ways: 1, bench: 1, cheer: 1,
    /** Camp: a night's camps start at `base` and gain `per` a level, `most` more at most; at level `lightAt` each camp gives `light`. */
    camp: { base: 1, per: 1, most: 2, lightAt: 3, light: 10 } },
  /** A street cleared by night gladdens the quarter it mirrors once in this many days (docs/city.md, "The night and the road come home"). */
  glad: 7,
  /** Each city's day, as a day of the 120-day year, for the five cities in the pack's order. */
  days: [10, 50, 76, 100, 117],
  /** A woman brings her project once she's this close. */
  bringsAt: ['friend', 'trusted', 'dating', 'true-love'] as readonly string[],
} as const

export type Step = 'door' | 'vote' | 'build' | 'ribbon' | 'open'
export interface Project {
  /** `works/<quarter>/<rank>`, or `hers/<heroine>`. */
  id: string
  quarter: Quarter
  /** Public works: 1, 2 or 3. */
  rank?: 1 | 2 | 3
  her?: string
  kind?: Kind
  /** Where it's got to. `build` turns to a ribbon to cut once its days are done (`ready`). */
  step: Exclude<Step, 'ribbon'>
  /** The day it came to its step. */
  since: number
  /** Public works: which way you opened it. */
  choice?: 0 | 1
}
export interface City {
  standing: Record<Quarter, number>
  projects: Project[]
  /** Who's brought her project, so nobody brings two. */
  brought: string[]
  /** The last day the council sat. */
  sat?: number
  /** Where a cleared street's colour came back, and the day you cleared it: `market`, `river` or `cafe`. */
  colour?: Partial<Record<Mirrored, number>>
  /** The last day a cleared street gladdened each quarter. */
  glad?: Partial<Record<Quarter, number>>
  /** The green belt's agreements (docs/city.md): the season each farm's crew was last given what they asked. */
  belt?: Partial<Record<Quarter, number>>
  /** The radio's interview (docs/city.md): the last one you gave, its day, what it was about and your answer. */
  radio?: { day: number; about: Quarter; choice: 0 | 1 }
}
/** The home crossing's three streets mirror real places round your house: the market row, the tram bend and the café mile. */
export const MIRRORED = ['market', 'river', 'cafe'] as const
export type Mirrored = (typeof MIRRORED)[number]
const quarterOfPlace = (place: Mirrored): Quarter => (place === 'cafe' ? 'market' : place)

export const startCity = (): City => ({ standing: Object.fromEntries(QUARTERS.map(quarter => [quarter, CITY.standing.start])) as Record<Quarter, number>, projects: [], brought: [] })
const clamp = (n: number) => Math.max(0, Math.min(CITY.standing.most, n))
const raise = (city: City, quarter: Quarter, by: number): City => ({ ...city, standing: { ...city.standing, [quarter]: clamp(city.standing[quarter] + by) } })
const hash = (text: string) => [...text].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) >>> 0, 7)

/** Her project's kind, until the pack carries hers: the same for her every time. */
export const dealKind = (her: string): Kind => KINDS[hash(her) % KINDS.length]!
/** What a project asks of a seat. */
export const askOf = (project: Pick<Project, 'rank'>): number => (project.rank ? CITY.ask.works[project.rank - 1]! : CITY.ask.hers)
const workOf = (project: Pick<Project, 'rank'>): number => (project.rank ? CITY.work.works[project.rank - 1]! : CITY.work.hers)
/** Its step as the player sees it: a finished build is a ribbon to cut. */
export const stepOf = (project: Project, day: number): Step => (project.step === 'build' && day >= project.since + workOf(project) ? 'ribbon' : project.step)
/** The effect a project gives once it's open: a public work's by the way you chose, hers by her kind. */
export const effectOf = (project: Project): Effect | undefined =>
  project.rank ? (project.choice === undefined ? undefined : WORK_EFFECTS[project.quarter][project.rank - 1]![project.choice]) : project.kind && KIND_EFFECT[project.kind]
export const isCouncilDay = (day: number): boolean => day >= CITY.council.from && (day - CITY.council.from) % CITY.council.every === 0

/** The next public work for each quarter: its next rank, once the last is open. */
function nextWork(city: City, quarter: Quarter): Project['rank'] | undefined {
  const mine = city.projects.filter(one => one.rank && one.quarter === quarter)
  if (mine.some(one => one.step !== 'open') || mine.length >= 3) return undefined
  return (mine.length + 1) as Project['rank']
}
/** Fills the hand to three public works not yet open: the quarters with the lowest standing first, then in `QUARTERS`' order. */
export function refill(city: City, day: number): City {
  let next = city
  for (;;) {
    const open = next.projects.filter(one => one.rank && one.step !== 'open').length
    if (open >= CITY.hand) return next
    const quarter = [...QUARTERS].sort((a, b) => next.standing[a] - next.standing[b] || QUARTERS.indexOf(a) - QUARTERS.indexOf(b)).find(one => nextWork(next, one))
    if (!quarter) return next
    const rank = nextWork(next, quarter)!
    next = { ...next, projects: [...next.projects, { id: `works/${quarter}/${rank}`, quarter, rank, step: 'door', since: day }] }
  }
}

/** Who'd bring her project to the desk today: whoever's closest to you, at Friend or closer, who hasn't brought hers, while
 * nobody else's is still on its way. `bonds` is Life's: tier, then bar. */
export function whoBrings(city: City, bonds: Readonly<Record<string, { tier: string | null; bar: number } | undefined>>): string | undefined {
  if (city.projects.some(one => one.her && one.step !== 'open')) return undefined
  const order = CITY.bringsAt
  return Object.entries(bonds).filter(([id, bond]) => bond?.tier && order.includes(bond.tier) && !city.brought.includes(id))
    .sort(([a, x], [b, y]) => order.indexOf(y!.tier!) - order.indexOf(x!.tier!) || y!.bar - x!.bar || a.localeCompare(b))[0]?.[0]
}

/** The day's matter at the desk (docs/city.md, "The four steps"): her project when she brings one, then the oldest public work
 * waiting for its door, then a small matter between two quarters. */
export type Matter =
  | { kind: 'hers'; her: string; quarter: Quarter; lowest: Quarter }
  | { kind: 'belt'; quarter: Quarter }
  | { kind: 'door'; project: Project }
  | { kind: 'small'; quarters: readonly [Quarter, Quarter] }
export function matterOn(city: City, day: number, seed: number, brings?: { her: string; quarter: Quarter }): Matter {
  if (brings && isQuarterOf(brings.quarter)) return { kind: 'hers', ...brings, lowest: lowest(city) }
  const farm = beltOn(day)
  if (farm) return { kind: 'belt', quarter: farm }
  const door = city.projects.find(one => one.step === 'door')
  if (door) return { kind: 'door', project: door }
  const a = (day + Math.abs(seed)) % QUARTERS.length, b = (a + 1 + ((day * 7 + Math.abs(seed)) % (QUARTERS.length - 1))) % QUARTERS.length
  return { kind: 'small', quarters: [QUARTERS[a]!, QUARTERS[b]!] }
}
const isQuarterOf = (id: string): id is Quarter => (QUARTERS as readonly string[]).includes(id)
const lowest = (city: City): Quarter => [...QUARTERS].sort((a, b) => city.standing[a] - city.standing[b] || QUARTERS.indexOf(a) - QUARTERS.indexOf(b))[0]!

/** Your answer to the day's matter. Either answer is a good one, and moves a project on or pleases a quarter. */
export function answer(city: City, matter: Matter, choice: 0 | 1, day: number, kind?: Kind): City {
  if (matter.kind === 'small') return raise(city, matter.quarters[choice], CITY.standing.desk)
  // Kept as it stands, nothing changes; given what they ask, the quarter's glad and its cart brings two this season.
  if (matter.kind === 'belt') return choice === 0 ? city : raise({ ...city, belt: { ...city.belt, [matter.quarter]: seasonOf(day) } }, matter.quarter, BELT.standing)
  if (matter.kind === 'door') {
    const projects = city.projects.map(one => (one.id === matter.project.id ? { ...one, step: 'vote' as const, since: day, choice } : one))
    return raise({ ...city, projects }, matter.project.quarter, CITY.standing.door)
  }
  const project: Project = { id: `hers/${matter.her}`, quarter: matter.quarter, her: matter.her, kind: kind && (KINDS as readonly string[]).includes(kind) ? kind : dealKind(matter.her), step: 'vote', since: day }
  return raise({ ...city, projects: [...city.projects, project], brought: [...city.brought, matter.her] }, choice === 0 ? matter.quarter : matter.lowest, CITY.standing.desk)
}

/** Passes every line `passes` says yes to, on the council's day: a line sent that same day waits for the next sitting. */
export function sitting(city: City, day: number, passes: (project: Project) => boolean = () => true): City {
  if (!isCouncilDay(day)) return city
  return { ...city, projects: city.projects.map(one => (one.step === 'vote' && one.since < day && passes(one) ? { ...one, step: 'build' as const, since: day } : one)) }
}

/** The two seats that would like the chair empty again: chosen from the save's seed, for good (docs/city.md, "The council"). */
export function contrary(seed: number): readonly [Quarter, Quarter] {
  const n = Math.abs(Math.trunc(seed)), a = n % QUARTERS.length, b = (a + 1 + (Math.floor(n / QUARTERS.length) % (QUARTERS.length - 1))) % QUARTERS.length
  return [QUARTERS[a]!, QUARTERS[b]!]
}
export interface Vote { seat: Quarter; yes: boolean; /** Yes only because you leaned on her. */ leaned?: boolean }
/** The lines the council votes at its next sitting, the oldest first. */
export const waiting = (city: City, day: number): Project[] => city.projects.filter(one => one.step === 'vote' && one.since < day).sort((a, b) => a.since - b.since)
/** How each seat votes on a line: yes when her quarter's standing is at least its ask (two more for the contrary two), or it's in
 * her own quarter. `lean` turns that seat's no into a yes. */
export function votesOn(city: City, project: Project, seed: number, lean?: Quarter): Vote[] {
  const against = contrary(seed)
  return QUARTERS.map(seat => {
    const yes = seat === project.quarter || city.standing[seat] >= askOf(project) + (against.includes(seat) ? CITY.council.contrary : 0)
    return yes ? { seat, yes } : seat === lean ? { seat, yes: true, leaned: true } : { seat, yes }
  })
}
export const carried = (votes: readonly Vote[]): boolean => votes.filter(one => one.yes).length >= CITY.council.pass
/** The council sits: every line waiting is voted. Once a sitting you may lean on one seat for one line, turning her no into a
 * yes for 2 of her quarter's standing. A line that fails waits for the next sitting. */
export function council(city: City, day: number, seed: number, lean?: { seat: Quarter; project: string }): City {
  if (!isCouncilDay(day) || city.sat === day) return city
  let next: City = city
  for (const line of waiting(city, day)) {
    const votes = votesOn(next, line, seed, lean?.project === line.id ? lean.seat : undefined)
    if (!carried(votes)) continue
    // Leaning costs only when it counts: the line would have failed without her (docs/city.md, "The council").
    const needed = votes.some(one => one.leaned) && !carried(votesOn(next, line, seed))
    next = { ...next, projects: next.projects.map(one => (one.id === line.id ? { ...one, step: 'build' as const, since: day } : one)) }
    if (needed) next = raise(next, lean!.seat, -CITY.standing.lean)
  }
  return { ...next, sat: day }
}

/** Cuts a project's ribbon: it's open, its effect starts, and its quarter's glad. */
export function cut(city: City, id: string, day: number): City | string {
  const project = city.projects.find(one => one.id === id)
  if (!project || stepOf(project, day) !== 'ribbon') return 'There\'s no ribbon to cut.'
  const projects = city.projects.map(one => (one.id === id ? { ...one, step: 'open' as const, since: day } : one))
  return refill(raise({ ...city, projects }, project.quarter, CITY.standing.open), day)
}

/** How far each effect has come: a level for each open project that gives it, up to three. `more` adds levels from elsewhere,
 * such as a base's business. */
export function levels(city: City | undefined, more: readonly Effect[] = []): Record<Effect, number> {
  const given = [...(city?.projects ?? []).filter(one => one.step === 'open').map(effectOf), ...more]
  return Object.fromEntries(EFFECTS.map(effect => [effect, Math.min(CITY.levels, given.filter(one => one === effect).length)])) as Record<Effect, number>
}
/** What the levels do to a night, the workbench and a contest. */
export interface Boons { suppers: number; lampLight: number; ways: number; bench: number; camps: number; campLight: number; cheer: number }
export function boonsOf(level: Readonly<Record<Effect, number>>): Boons {
  const B = CITY.boons
  return { suppers: level.suppers * B.suppers, lampLight: level.lamps * B.lamps, ways: level.ways * B.ways, bench: level.bench * B.bench, camps: B.camp.base + Math.min(B.camp.most, level.camp) * B.camp.per, campLight: level.camp >= B.camp.lightAt ? B.camp.light : 0, cheer: level.cheer * B.cheer }
}
/** The sign a quarter shows: its latest open project's. */
export const signIn = (city: City | undefined, quarter: Quarter): Project | undefined => city?.projects.filter(one => one.quarter === quarter && one.step === 'open').at(-1)

/** What the night brings home (docs/city.md, "The night and the road come home"): each street cleared tonight colours its real place
 * for the next day, and gladdens its quarter, once a week each. The city doesn't know why. */
export function cleared(city: City, streets: readonly number[], day: number): City {
  let next = city
  for (const street of streets) {
    const place = MIRRORED[street]
    if (!place) continue
    const quarter = quarterOfPlace(place), last = next.glad?.[quarter]
    next = { ...next, colour: { ...next.colour, [place]: day } }
    if (last === undefined || day - last >= CITY.glad) next = { ...raise(next, quarter, 1), glad: { ...next.glad, [quarter]: day } }
  }
  return next
}
/** Whether a place has its colour back today: cleared the night before. */
export const colourBack = (city: City | undefined, place: string, day: number): boolean => (city?.colour as Record<string, number> | undefined)?.[place] === day - 1
/** What each base's business sends home, in the order its base was first worked on: a level of one effect each. */
export const BASE_EFFECTS: readonly Effect[] = ['suppers', 'lamps', 'ways', 'bench', 'camp']
export const baseEffects = (open: readonly string[]): Effect[] => open.slice(0, BASE_EFFECTS.length).map((_, i) => BASE_EFFECTS[i]!)
/** Which of the five cities, in the pack's order, has its day today, if any. */
export const cityDayOn = (day: number): number | undefined => { const of = ((day - 1) % 120) + 1, i = (CITY.days as readonly number[]).indexOf(of); return i < 0 ? undefined : i }

/** The radio's interview (docs/city.md, "The radio's interview"): once a week, the day before the council sits. Either answer
 * gladdens: make the case for one quarter's line, or talk about the whole city, which lifts every quarter at the lowest standing. */
export const RADIO = { standing: 1 } as const
/** The day before the council sits. */
export const isRadioDay = (day: number): boolean => isCouncilDay(day + 1)
/** What the interview asks about: the line waiting for tomorrow's sitting with the fewest yeses, or with none waiting, the quarter
 * with the lowest standing. */
export function radioQuestion(city: City, day: number, seed: number): { quarter: Quarter; project?: Project } {
  const lines = waiting(city, day + 1).map(project => ({ project, yes: votesOn(city, project, seed).filter(one => one.yes).length }))
  const hardest = lines.sort((a, b) => a.yes - b.yes)[0]?.project
  return hardest ? { quarter: hardest.quarter, project: hardest } : { quarter: lowest(city) }
}
/** Your answer at the radio: 0 makes the case for its quarter, 1 talks about the whole city. */
export function interview(city: City, day: number, seed: number, choice: 0 | 1): City {
  const { quarter } = radioQuestion(city, day, seed), least = Math.min(...QUARTERS.map(one => city.standing[one]))
  const glad = choice === 0 ? raise(city, quarter, RADIO.standing) : QUARTERS.filter(one => city.standing[one] === least).reduce((next, one) => raise(next, one, RADIO.standing), city)
  return { ...glad, radio: { day, about: quarter, choice } }
}

/** A city's coven woman freed in its mirror (docs/foes.md, "Freed", HR29: the city changes, and so does she): the day she's freed,
 * the quarter with the lowest standing is glad of it, and on her city's day she visits home, at the market. */
export const FREED = { standing: 1 } as const
export interface Freed { region: string; coven: string; rank: string; slot: string; day: number }
/** The city hears she's free: the quarter furthest behind is glad. */
export const gladFreed = (city: City): City => raise(city, lowest(city), FREED.standing)
