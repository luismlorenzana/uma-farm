// docs/life.md and docs/city.md. The desk's answer and the city it changes are one command: Life's once-a-day check, then the
// city's own step, with no second write and no bond points. Old saves start with no city, and get one at their next turn.
import { hasTier, refuse, type GameEvent, type Module, type StoryState } from '@luismlorenzana/uma-engine'
import { festivalOn, FULL_BAR, life, MAPS, placeLife, MOMENTS_KEPT, moodOf, nextWith, placeOf, skyOf, tuneLife, type LifeState, type LifeCommand } from '@luismlorenzana/uma-life'
import { answer, BELT, cleared, CITY, council, lightUp, lookAfter, restDay, thank, gladFreed, type Freed, homePart, interview, isRadioDay, cropOf, cut, FARM_TUNING, dimmed, GATHER, isCouncilDay, isQuarter, levels, matterOn, QUARTERS, refill, ribbonCost, shortfallOf, signIn, SIDES, startCity, whoBrings, type City, type Matter, type Quarter, type Side, type StoresView } from '@farm/rules/world'
import { contestOn, playContest, spiritsOf, type Contest, type Result } from '@farm/rules/contest'
import type { Part } from '@farm/rules/battle'

/** The Farm's own Spark (docs/life.md, "The Farm's own Spark pace"): food from the farms carries real colour, so a meal and a supper
 * give more than the shared table, and a festival is all colour. Everything else is Life's shared table. */
export { FARM_TUNING }
tuneLife('farm', FARM_TUNING)
/** Where the women's own projects stand on Life's map (docs/city.md, "She works her own project"): one workplace in each quarter, named
 * by the pack's `place/<quarter>-projects`. Each starts shut, so Life places nobody there, and opens when a woman's own project opens
 * in its quarter (`life/open`); she works there, and rests on her own day (`life/workplace`). */
export const projectsSpot = (quarter: Quarter): string => `${quarter}-projects`
placeLife('farm', Object.fromEntries(QUARTERS.map((quarter, i) => [MAPS.farm.areas[i]!.id, [{ id: projectsSpot(quarter), work: true as const, indoors: true as const, closed: true as const }]])))

/** The game's own words for each quarter's three public works, until the pack names them (`works/<quarter>/<n>`): the work, and
 * its two ways. The first rank is what the desk asked before there were ranks. */
export const WORKS: Readonly<Record<Quarter, readonly (readonly [string, string, string])[]>> = {
  market: [['Stall permits', 'A food market', 'Farm stalls'], ['Market hall', 'A farm counter', 'A festival stage'], ['The square', 'Kitchen row', 'A tool library']],
  hill: [['Roof access', 'Night lift', 'Open stairs'], ['The terraces', 'Garden steps', 'A viewing stand'], ['The observatory', 'Lamps on the path', 'A herb terrace']],
  river: [['The riverside', 'A towpath', 'Supper boats'], ['The quay', 'Quay kitchens', 'Lit moorings'], ['The bridges', 'A footbridge', 'A concert pier']],
  works: [['Workshop fund', 'Shared tools', 'Workshop lights'], ['The yards', 'A second bench', 'Shared stores'], ['The foundry', 'Kiln lights', 'A back gate']],
  shore: [['Team grounds', 'Practice track', 'A fish market'], ['The boardwalk', 'A grandstand', 'Beach kitchens'], ['The harbour', 'Net lofts', 'A regatta course']],
}
/** The desk's five works before there were ranks, in its old order, for the signs an older save put up. */
const BEFORE: readonly (readonly [Quarter, string, string])[] = [['hill', 'Open stairs', 'Night lift'], ['market', 'More market tables', 'Covered stalls'], ['works', 'Shared tools', 'Practice booths'], ['river', 'Floating stage', 'Choir steps'], ['shore', 'Practice track', 'Equipment store']]
/** Her project's words by its kind, until the pack names it (`place/<her>-project`). */
export const KIND_WORDS: Readonly<Record<string, string>> = { kitchen: 'A kitchen', clinic: 'A clinic', garden: 'A garden', workshop: 'A workshop', shop: 'A shop', studio: 'A studio', show: 'A show', team: 'A team' }

type Site = { matter: number; choice: 0 | 1 }
export type Booking = { day: number; answer: string; choice: string; at: number }
export type Book = { type: 'life/book'; her: string; when: Booking }
/** Cuts a finished project's ribbon (docs/city.md, "The four steps"). */
export type Ribbon = { type: 'life/ribbon'; project: string }
/** The mayor asks her to look after a public work near her project, or thanks whoever does (docs/city.md, "Facilities"). */
export type LookAfter = { type: 'life/look-after'; facility: string; her: string }
export type Thank = { type: 'life/thank'; facility: string }
/** Hears the council's vote today, leaning on one seat for one line if you choose (docs/city.md, "The council"). */
export type Sit = { type: 'life/council'; lean?: { seat: Quarter; project: string } }
/** Your team's festival contest (docs/contests.md): who takes each event, by her part from the pack's sheet, and where you cheer. */
export type Enter = { type: 'life/contest'; seats: { who: string; part: Part }[]; cheer: number[] }
/** What a festival's contest came to, kept for the day so the prize is given once. */
export interface Entered { festival: string; won: boolean; wins: number; with: string[] }
/** A married woman chooses her room upstairs: the early light, or the quiet afternoons (docs/city.md, "Your house"). */
export type Room = { type: 'life/room'; her: string; side: Side }
/** The city, and the day's matter fixed when the day began, so the same file stays on the desk all day. */
export type CityToday = City & { deskOn?: { day: number; matter: Matter } }
export type Town = LifeState & { weddings?: Record<string, Booking>; sites?: Partial<Record<Quarter, Site>>; city?: CityToday; contests?: Record<number, Entered>; rooms?: Record<string, Side>
  /** The day you last ate from the garden menu with her (docs/city.md, "Gathering"), and the last evening you worked a shift. */
  menu?: number; shift?: number
  /** Lantern night (docs/city.md, "Lantern night"): its day, who went to the festival with you, and the day your light was lowered. */
  lantern?: { day: number; with: string[]; lowered?: number }
  /** The day each team's Lost came home, by the team's number (docs/night.md, "Lost things, and the Lost"). */
  lost?: Record<number, number>
  /** Every city's coven woman you've freed in its mirror, and the day (docs/foes.md, "Freed"). */
  freed?: Freed[] }
/** Your answer in the radio's interview room, the day before the council sits (docs/city.md, "The radio's interview"). */
export type Interview = { type: 'life/radio'; choice: 0 | 1 }
/** Lowers your light into the courtyard well on lantern night's evening, beside whoever went to the festival with you. */
export type Lower = { type: 'life/lower' }
/** The Lost (docs/night.md, "Lost things, and the Lost"): a team's `lost` chapter brings home somebody the Hollow took. Life hears
 * of it as a moment, and the city knows for a week. */
export const LOST_HOME = { days: 7 } as const
function lostHome(state: Town, brought: readonly string[] | undefined, by: string | undefined): Town {
  const fresh = (brought ?? []).flatMap((id) => { const team = /^party\/(\d+)\/lost$/.exec(id)?.[1]; return team !== undefined && state.lost?.[Number(team)] === undefined ? [Number(team)] : [] })
  if (!fresh.length) return state
  return { ...state, lost: { ...state.lost, ...Object.fromEntries(fresh.map((team) => [team, state.day])) },
    ...(by && { toTalkAbout: [...state.toTalkAbout, ...fresh.map(() => ({ kind: 'lost-home', by }))].slice(-MOMENTS_KEPT) }) }
}
/** A coven woman freed by night (docs/foes.md, "Freed"): kept, once a woman, so her city's day can bring her home, and the city's glad
 * of it. She's known by where she was freed, her coven and her rank, and her slot once the pack names her: every woman freed by night
 * has an empty one until then. Life hears of her from the fight's own `freed` moment, by whoever freed her, so not again here. */
const sameWoman = (one: Omit<Freed, 'day'>, other: Omit<Freed, 'day'>): boolean => one.region === other.region && one.coven === other.coven && one.rank === other.rank && one.slot === other.slot
function freedHome(state: Town, freed: Omit<Freed, 'day'> | undefined): Town {
  if (!freed || state.freed?.some((one) => sameWoman(one, freed))) return state
  return { ...state, freed: [...(state.freed ?? []), { ...freed, day: state.day }], city: gladFreed(cityOf(state)) }
}
/** Somebody the Hollow took is home: the market's sign says so for a week after. */
export const homeNow = (state: Pick<Town, 'lost' | 'day'>): boolean => Object.values(state.lost ?? {}).some((day) => state.day >= day && state.day - day < LOST_HOME.days)
/** Where the Lantern House is on Life's map of the city: a married woman's room, and the guest room's morning (docs/city.md). */
export const AT_HOME = { area: MAPS.farm.areas.find((one) => one.spots.some((spot) => spot.id === 'house-cafe'))?.id ?? MAPS.farm.areas[0]!.id, spot: 'house-cafe' } as const
/** Every woman whose project is open works at it, in her quarter, and rests on her own day of the week, the stores' too (docs/city.md,
 * "Gathering"): passed again only when it changes. */
function placedAtWork(state: Town, world: Parameters<typeof life.apply>[2]): Town {
  let next = state
  for (const project of cityOf(state).projects) {
    if (!project.her || project.step !== 'open' || !state.cast[project.her]) continue
    const workplace = { area: MAPS.farm.areas[QUARTERS.indexOf(project.quarter)]!.id, spot: projectsSpot(project.quarter), rests: restDay(project.her, state.seed) }, now = state.workplaces?.[project.her]
    if (now?.area === workplace.area && now.spot === workplace.spot && now.rests === workplace.rests) continue
    if (!next.opened?.includes(workplace.spot)) next = life.apply(next, { type: 'life/open', place: workplace.spot }, world).state as Town
    next = life.apply(next, { type: 'life/workplace', heroine: project.her, workplace }, world).state as Town
  }
  return next
}
/** Every married woman with a room is at home on her side of the day, as Life places her: passed again only when it changes. */
function placedHome(state: Town, world: Parameters<typeof life.apply>[2]): Town {
  let next = state
  for (const [her, side] of Object.entries(state.rooms ?? {})) {
    const part = homePart(side), home = state.homes?.[her]
    if (!state.promises?.[her]?.married || (home?.part === part && home.area === AT_HOME.area && home.spot === AT_HOME.spot)) continue
    next = life.apply(next, { type: 'life/home', heroine: her, home: { part, ...AT_HOME } }, world).state as Town
  }
  return next
}
/** The winter festival is lantern night (`games/farm/hub.md`): the city lowers its lights into the wells for the lost. */
export const isLanternNight = (state: Pick<LifeState, 'day' | 'days'>): boolean => festivalOn('farm', state.day, state.days)?.season === 3
/** An evening's part-time shift with her in a quarter, and supper after: an evening together (docs/city.md, "Gathering"). */
export type Shift = { type: 'life/shift'; quarter: Quarter; with: string }

/** The city as it stands, for a save that hasn't had a turn since there was one. */
export const cityOf = (state: Pick<Town, 'city' | 'day'>): CityToday => state.city ?? refill(startCity(), state.day)
/** The quarter she's in now, by Life's own area for her (docs/world.md, "Names"). */
export function quarterNow(state: Town, her: string): Quarter | undefined {
  const area = placeOf(state, 'farm', her).area
  return isQuarter(area) ? area : QUARTERS[MAPS.farm.areas.findIndex(one => one.id === area)]
}
/** Her own quarter, from Life's cast: Life's areas are the quarters in order (docs/world.md, "Names"). */
const castQuarter = (state: Town, her: string): Quarter | undefined => { const area = state.cast[her]?.area; return area ? (isQuarter(area) ? area : QUARTERS[MAPS.farm.areas.findIndex(one => one.id === area)]) : undefined }
/** Where she'd look after a facility: near her project when she has one, else her own quarter (docs/city.md, "Facilities"). */
export const quarterOfHer = (state: Town, her: string): Quarter | undefined => cityOf(state).projects.find(one => one.her === her)?.quarter ?? castQuarter(state, her)
/** Who brings her project today, and where it'll stand: her own quarter, from Life's cast. */
function brings(state: Town, city: City): { her: string; quarter: Quarter } | undefined {
  const her = whoBrings(city, state.bonds), area = her && state.cast[her]?.area
  // Life's areas are the quarters in order (docs/world.md, "Names").
  const quarter = area && (isQuarter(area) ? area : QUARTERS[MAPS.farm.areas.findIndex(one => one.id === area)])
  return her && quarter ? { her, quarter } : undefined
}
/** Today's matter on the desk: the one the day began with, or worked out now for a save that hasn't turned a day since. */
export const deskMatter = (state: Town): Matter => {
  const city = cityOf(state)
  return city.deskOn?.day === state.day ? city.deskOn.matter : matterOn(city, state.day, state.seed, brings(state, city))
}

/** A quarter's sign: its latest open project's, or the sign an older save's desk put up. */
export function streetSign(life: Town, quarter: Quarter): string | undefined {
  const open = signIn(life.city, quarter)
  if (open?.rank) return WORKS[open.quarter][open.rank - 1]?.[1 + (open.choice ?? 0)]
  if (open?.kind) return KIND_WORDS[open.kind]
  const sign = life.sites?.[quarter], before = sign && BEFORE[sign.matter]
  return sign && before?.[0] === quarter ? before[1 + sign.choice] : undefined
}

export function freeDay(state: Town, day: number, her: string) {
  return Number.isSafeInteger(day) && day >= state.day && !festivalOn('farm', day, state.days) &&
    !state.plans.some(p => p.day === day) &&
    !Object.entries(state.weddings ?? {}).some(([id, plan]) => id !== her && plan.day === day)
}

/** Life's stall the contest stands in for, as the friendly throw's contest always has. */
export const CONTEST_STALL = 3
/** Today's festival contest, when there is one for you (docs/contests.md, "When and who"): a festival but the winter one, at its
 * first stop, with five of one team whose party chat you've had, and not played yet. */
export function contestToday(state: Town, story: StoryState | undefined): Contest | undefined {
  const fair = state.fair, festival = festivalOn('farm', state.day, state.days), party = fair?.with[0] && state.cast[fair.with[0]]?.party
  if (!fair || !festival || festival.season === 3 || fair.stops.length || fair.with.length !== 5 || party === undefined || state.contests?.[state.day]) return undefined
  if (!story?.played.some(one => one.scene.startsWith(`party/${party}/chat`))) return undefined
  return contestOn(festival.id, state.day, state.seed, Math.floor((state.day - 1) / 120))
}
export type { Result }

/** A new day for the city: a council day you didn't open sits without you at its end, and the desk's matter is settled for the
 * day just begun. `before` is the day that's ending. */
function newDay(state: Town, before: Town): CityToday {
  const ended = council(cityOf(before), before.day, before.seed), city = refill(ended, state.day)
  return { ...city, deskOn: { day: state.day, matter: matterOn(city, state.day, state.seed, brings(state, city)) } }
}

export const farmLife: Module<Town, LifeCommand | Book | Ribbon | Sit | Enter | Room | Shift | Lower | Interview | LookAfter | Thank> = {
  ...life,
  apply(state: Town, command, world) {
    if (command.type === 'life/book') {
      const { her, when } = command
      const next = nextWith({ bonds: state.bonds, cast: state.cast }, 'farm', her)
      if (next?.step !== 'true-love' || (!next.ready && !state.promises?.[her]) || state.bonds[her]?.tier !== 'dating') return refuse('Give it time.')
      if (!freeDay(state, when.day, her)) return refuse('Pick another day.')
      const free = state.promises?.[her] ? state : life.apply(state, { type: 'life/agree', heroine: her }, world).state
      const booked = life.apply(free, { type: 'life/schedule', heroine: her, day: when.day }, world)
      return { ...booked, state: { ...booked.state, weddings: { ...state.weddings, [her]: when } } }
    }
    if (command.type === 'life/ribbon') {
      // Its ribbon is paid from the budget (docs/city.md, "Gathering"), and her first shop to open sets the shops up.
      const project = cityOf(state).projects.find(one => one.id === command.project), kept = world.read<StoresView>('stores')
      if (project && kept && (kept.have.budget ?? 0) < ribbonCost(project)) return refuse('The budget can\'t pay for its ribbon yet.')
      const after = cut(cityOf(state), command.project, state.day)
      if (typeof after === 'string') return refuse(after)
      return { state: placedAtWork({ ...state, city: { ...cityOf(state), ...after } }, world), ...(project && kept && { events: [{ type: 'farm/stores' as const, spend: { budget: ribbonCost(project) }, ...(project.her && !kept.open?.shops && { open: 'shops' }) }] }) }
    }
    if (command.type === 'life/look-after') {
      const after = lookAfter(cityOf(state), command.facility, command.her, quarterOfHer(state, command.her), !!state.cast[command.her] && hasTier(state.bonds[command.her]?.tier ?? null, 'friend'), state.day)
      return typeof after === 'string' ? refuse(after) : { state: { ...state, city: after } }
    }
    if (command.type === 'life/thank') {
      const after = thank(cityOf(state), command.facility)
      return typeof after === 'string' ? refuse(after) : { state: { ...state, city: after } }
    }
    if (command.type === 'life/radio') {
      const city = cityOf(state)
      if (!isRadioDay(state.day)) return refuse('The radio\'s interview is the day before the council sits.')
      if (city.radio?.day === state.day) return refuse('You\'ve given this week\'s interview.')
      if (command.choice !== 0 && command.choice !== 1) return refuse('There\'s no such answer.')
      return { state: { ...state, city: { ...city, ...interview(city, state.day, state.seed, command.choice) } } }
    }
    if (command.type === 'life/lower') {
      if (!isLanternNight(state)) return refuse('It isn\'t lantern night.')
      if (state.part !== 'evening' || state.fair) return refuse('The lights go down after dusk.')
      if (state.lantern?.lowered === state.day) return refuse('Your light\'s lowered already.')
      return { state: { ...state, lantern: { day: state.day, with: state.lantern?.day === state.day ? state.lantern.with : [], lowered: state.day } } }
    }
    if (command.type === 'life/shift') {
      if (!isQuarter(command.quarter)) return refuse('There\'s no such quarter.')
      if (state.shift === state.day) return refuse('Tonight is already taken.')
      // Life's own evening with her, supper after the shift: her bond, and the garden menu if the café has it.
      const evening = farmLife.apply(state, { type: 'life/evening', as: 'supper', with: [command.with] }, world), after = evening.state, city = cityOf(after)
      const standing = { ...city.standing, [command.quarter]: Math.min(CITY.standing.most, city.standing[command.quarter] + GATHER.shift.standing) }
      return { state: { ...after, shift: state.day, city: { ...city, standing } }, events: [...(evening.events ?? []), { type: 'farm/stores', add: { budget: GATHER.shift.budget } }] }
    }
    if (command.type === 'life/contest') {
      const contest = contestToday(state, world.read<StoryState>('story')) ?? refuse('There\'s no contest for you today.')
      const result = playContest(contest, command.seats.map(one => ({ ...one, spirits: spiritsOf(moodOf(skyOf(state, 'farm'), one.who, state.day)) })), command.cheer, shortfallOf(world.read<StoresView>('stores')).budget ? 0 : levels(state.city, state.day).cheer)
      if (typeof result === 'string') return refuse(result)
      if (command.seats.some(one => !state.fair!.with.includes(one.who))) return refuse('Everybody takes one event.')
      // It's the festival's contest stop, and the five each have a moment of it for Life to talk about.
      const stopped = life.apply(state, { type: 'life/stop', stall: CONTEST_STALL }, world).state as Town, city = cityOf(state)
      const glad = result.won ? { ...city, standing: Object.fromEntries(QUARTERS.map(one => [one, Math.min(10, city.standing[one] + 1)])) as City['standing'] } : city
      return { state: { ...stopped, city: glad, contests: { ...state.contests, [state.day]: { festival: contest.festival, won: result.won, wins: result.wins, with: [...state.fair!.with] } },
        toTalkAbout: [...stopped.toTalkAbout, ...state.fair!.with.map(by => ({ kind: result.won ? 'contest-won' : 'contest', by }))].slice(-MOMENTS_KEPT) } }
    }
    if (command.type === 'life/room') {
      if (state.bonds[command.her]?.tier !== 'true-love') return refuse('Her room waits for the day she moves in.')
      if (!(SIDES as readonly string[]).includes(command.side)) return refuse('There\'s no such room.')
      // Life places her at home on her side of the day, once she's married (docs/city.md, "Your house").
      return { state: placedHome({ ...state, rooms: { ...state.rooms, [command.her]: command.side } }, world) }
    }
    if (command.type === 'life/council') {
      const city = cityOf(state)
      if (!isCouncilDay(state.day)) return refuse('The council sits on the first day of the week.')
      if (city.sat === state.day) return refuse('The council has sat today.')
      return { state: { ...state, city: { ...city, ...council(city, state.day, state.seed, command.lean) } } }
    }
    // A district the grid can't keep lit closes its afternoon visits (docs/city.md, "Upkeep").
    if (command.type === 'life/visit' && state.part === 'second') {
      const dark = dimmed(world.read<StoresView>('stores'), cityOf(state).standing)
      if (command.with.some(id => dark.includes(quarterNow(state, id)!))) return refuse('The lights are down there this afternoon.')
    }
    if (command.type === 'life/evening' && state.shift === state.day) return refuse('You\'re on shift tonight.')
    // The green belt's agreements (docs/city.md): giving a crew what they ask is paid from the budget, when it can.
    const asked = command.type === 'life/desk' && command.choice === 1 && deskMatter(state).kind === 'belt' && state.desk?.day !== state.day, kept = world.read<StoresView>('stores')
    if (asked && kept && (kept.have.budget ?? 0) < BELT.ask) return refuse('The budget can\'t give the crew that yet.')
    let result = life.apply(state, command, world)
    // Lantern night: whoever goes to the festival with you lowers a light beside yours that evening; and an evening with her that
    // night fills her Spark as her Ember night does (docs/city.md, "Lantern night").
    if (command.type === 'life/festival' && isLanternNight(state)) return { ...result, state: { ...result.state, lantern: { day: state.day, with: [...command.with] } } }
    if (command.type === 'life/evening' && (command.as === 'out' || command.as === 'date' || command.as === 'supper') && isLanternNight(state)) {
      const bonds = { ...result.state.bonds }
      for (const id of command.with) if (bonds[id]) bonds[id] = { ...bonds[id]!, bar: FULL_BAR }
      result = { ...result, state: { ...result.state, bonds } }
    }
    // A meal with her when the gardens have stocked the café: the garden menu, and a supper more down with you tonight (docs/city.md,
    // "Gathering"). Life's own meal gives the bond.
    if ((command.type === 'life/visit' && command.as === 'eat') || (command.type === 'life/evening' && command.as === 'supper')) {
      if (cropOf(world.read<StoresView>('stores')) >= GATHER.menu.crop && state.menu !== state.day) return { ...result, state: { ...result.state, menu: state.day }, events: [...(result.events ?? []), { type: 'farm/stores', draw: { source: 'gardens', amounts: { budget: GATHER.menu.crop } } }] }
    }
    if (result.state.day > state.day) {
      // Life's own paper would otherwise report a different file the next day. A room chosen before Life could place her is passed
      // on now, as is one whose wedding has come since. A quiet day ends the day too.
      const { desk: _, ...rest } = result.state as Town
      // The facilities on duty tomorrow draw their power now, before the dial settles the stores (docs/city.md, "Facilities").
      const lit = lightUp(newDay(rest, state), rest.day, rest.seed, world.read<StoresView>('stores')?.have.power)
      const events: GameEvent[] = [...(lit.draw ? [{ type: 'farm/stores' as const, spend: { power: lit.draw } }] : []), ...(result.events ?? [])]
      return { ...result, events, state: placedAtWork(placedHome({ ...rest, city: lit.city }, world), world) }
    }
    if (command.type !== 'life/desk') return result
    const city = cityOf(state), matter = deskMatter(state)
    // The answered file stays on the desk until the day ends.
    return { ...result, state: { ...result.state, city: { ...refill(answer(city, matter, command.choice, state.day), state.day), deskOn: { day: state.day, matter } } }, ...(asked && kept && { events: [...(result.events ?? []), { type: 'farm/stores' as const, spend: { budget: BELT.ask } }] }) }
  },
  /** Life hears the night as ever; the city hears which of the home crossing's streets were cleared (docs/city.md). */
  hear(state: Town, event, world) {
    const next = life.hear!(state, event, world) as Town, streets = event.type === 'battle/done' ? (event.report as { cleared?: number[] }).cleared : undefined
    const heard = streets?.length ? { ...next, city: { ...cityOf(next), ...cleared(cityOf(next), streets, next.day) } } : next
    if (event.type !== 'battle/done') return heard
    const report = event.report as { fought?: string[]; holderFreed?: Omit<Freed, 'day'> }
    return freedHome(lostHome(heard, world.read<{ brought?: string[] }>('rpg')?.brought, report.fought?.[0]), report.holderFreed)
  },
}
