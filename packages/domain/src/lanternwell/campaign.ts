import { parseLanternwellCatalog, type LanternwellCatalog, type LanternwellChapter } from './catalog'
import { ELEMENTS, STYLES, type Element, type EnemySpec, type Style } from './hollow'
import { parseLanternwellPresentation, type LanternwellPresentation } from './presentation'
import type { HomeGrade } from './home'
import { parseHomeSchedules, type HomeSchedule } from './home-schedule'
import { homeDateArea, parseHomeHouseholds, parseHomeMemories, parseHomeStories, parseLanternwellOpening, parseNamedDateStory, type HomeHousehold, type HomeMemory, type HomeScene, type HomeStory } from './home-story'
import { BOND_RANKS, dateScope, type BondRank, type HomeDateScript, type HomePerks } from './social'

interface LanternwellLine { speaker?: string; speakerLabel?: string; cue?: 'bloom' | 'charm' | 'name'; text: string }
export type Stance = 'guard' | 'focus'
export type ChapterNode =
  | { id: string; kind: 'scene'; lines: LanternwellLine[]; next: string; place?: string }
  | { id: string; kind: 'choice'; prompt: string; options: { id: string; label: string; stance: Stance; next: string; flag?: string }[] }
  | { id: string; kind: 'condition'; flag: string; yes: string; no: string }
  | { id: string; kind: 'camp'; next: string }
  | { id: string; kind: 'encounter'; place: string; arena?: 'surface'; fighters: { id: string; style: Style; element?: Element }[]; enemies: EnemySpec[]; next: string; seats?: number; rationGrade?: HomeGrade }
  | { id: string; kind: 'ending'; text?: string }

export interface ChapterScript {
  chapter: string
  entry: string
  sceneEntry?: string
  homeThread?: string
  heroineOpening?: { actor: string; attack: string; awakening: string }
  start: string
  nodes: ChapterNode[]
}

export interface LanternwellEdition extends LanternwellCatalog {
  campaign?: { version: 1; scripts: ChapterScript[]; dates?: HomeDateScript[]; perks?: HomePerks[]; presentation?: LanternwellPresentation; homeStories?: HomeStory[]; homeSchedules?: HomeSchedule[]; memories?: HomeMemory[]; households?: HomeHousehold[]; opening?: HomeScene[] }
}

export function homeWell(catalog: LanternwellCatalog) {
  return catalog.places.find(p => p.area === 'lantern-house' && p.kind === 'well')
}

export function chapterCity(catalog: LanternwellCatalog, chapter: LanternwellChapter) {
  const area = catalog.areas.find(a => a.id === chapter.area)
  return area?.kind === 'city' ? area.id : area?.city
}

function participants(chapter: LanternwellChapter) {
  return [...new Set([...chapter.leads, ...(chapter.cast === 'any' ? [] : chapter.cast)])]
}

function destinations(catalog: LanternwellCatalog, chapter: LanternwellChapter) {
  const city = chapterCity(catalog, chapter)
  const here = catalog.places.filter(p => p.area === (city ?? 'lantern-house'))
  if (city) {
    if (chapter.kind === 'base' || chapter.kind === 'evening') return here.filter(p => p.kind === 'base')
    if (chapter.kind === 'street') return here.filter(p => p.kind === 'street')
    return here.filter(p => p.kind === 'station' || p.id === 'seagate-ferry-hall')
  }
  if (!chapter.battles) return here.filter(p => p.kind === 'cafe' || p.kind === 'well')
  return here.filter(p => p.kind === 'well')
}

const chapterOpenings: Record<LanternwellChapter['kind'], string> = {
  bloom: 'A light has appeared below the well. Follow it with your companion.',
  gathering: 'The team has a route to inspect. Meet them at the checkpoint.',
  strike: 'The signal at the breach is growing. Reach it before the light goes out.',
  lost: 'A track disappears at the breach. Decide how to follow it.',
  lieutenant: 'The Hollow has sent a defender to the crossing.',
  reckoning: 'Your companion has come back to settle an old question.',
  arrive: 'The route has brought the team into a new city. Check in and learn where to look.',
  street: 'A local lead needs someone to follow it. Choose how to approach.',
  op: 'The street leads point to a shared breach. Plan the operation at camp.',
  base: 'The team has found a place to return between journeys.',
  evening: 'The team has called an evening gathering at its base.',
  reveal: 'Stories from the different roads now point to the same answer.',
  crossing: 'Two routes intersect here. Decide which side to secure first.',
  free: 'The breach offers a chance to bring someone back.',
  homecoming: 'The road has brought the travelers home together.',
  node: 'The team has traced a connection deeper into the Hollow.',
  court: 'The last route is open. Prepare together at the breach.',
  ending: 'The roads are quiet enough to hear what changed.',
}

/** Non-canonical mechanics rehearsal on the frozen IDs and prerequisites. */
export function createRehearsal(catalog: LanternwellCatalog): Map<string, ChapterScript> {
  const scripts = new Map<string, ChapterScript>()
  for (const chapter of catalog.chapters) {
    const city = chapterCity(catalog, chapter)
    const entries = destinations(catalog, chapter)
    const entry = entries[(chapter.kind === 'street' ? chapter.order : 0) % entries.length]
    const exact = catalog.areas.find(area => area.id === chapter.area && area.kind === 'hollow')
    const mirror = exact?.id ?? catalog.areas.find(area => area.kind === 'hollow' && area.city === city)?.id
    const hollow = catalog.places.filter(p => p.area === mirror)
    const roster = chapter.cast === 'any' && !chapter.leads.length ? catalog.people.map(person => person.id) : participants(chapter)
    if (!entry || (chapter.battles && (!hollow.length || !roster.length))) continue
    const next = chapter.battles ? 'camp-1' : 'ending'
    const nodes: ChapterNode[] = [
      { id: 'opening', kind: 'scene', lines: [{ text: chapterOpenings[chapter.kind] }], next: 'choice' },
      { id: 'choice', kind: 'choice', prompt: chapter.battles ? 'How should the group prepare?' : 'How should the group proceed?', options: [
        { id: 'gate', label: chapter.battles ? 'Warn the gate crew · stronger lantern' : 'Meet at the gate', stance: 'guard', next: 'gate' },
        { id: 'convoy', label: chapter.battles ? 'Warn the convoy · extra Focus' : 'Meet the convoy', stance: 'focus', next: 'convoy' },
      ] },
      { id: 'gate', kind: 'scene', lines: [{ text: 'The warning reaches the gate crew. They hold the crossing.' }], next },
      { id: 'convoy', kind: 'scene', lines: [{ text: 'The convoy gets the warning. Its crew shares what it learned.' }], next },
    ]
    for (let i = 0; i < chapter.battles; i++) {
      const seatCount = chapter.kind === 'bloom' || chapter.kind === 'reckoning' ? 1 : Math.min(5, roster.length)
      const fighters = Array.from({ length: seatCount }, (_, seat) => ({
        id: roster[(i * seatCount + seat) % roster.length]!, style: STYLES[seat % STYLES.length]!,
      }))
      const enemies = fighters.slice(0, seatCount < 3 ? 1 : seatCount < 5 ? 2 : 3).map((fighter, foe) => ({
        id: 'shade-' + (foe + 1), name: ['Crossing Shade', 'Hollow Watch', 'Lantern Wisp'][foe]!,
        hp: seatCount === 1 ? 8 : 8 + seatCount + i * 2, weak: fighter.style, shield: 2, power: 3 + i,
      }))
      nodes.push(
        { id: 'camp-' + (i + 1), kind: 'camp', next: 'front-' + (i + 1) },
        { id: 'front-' + (i + 1), kind: 'encounter', place: hollow[(chapter.order + i) % hollow.length]!.id, fighters, enemies,
          next: i + 1 < chapter.battles ? 'camp-' + (i + 2) : 'ending' },
      )
    }
    nodes.push({ id: 'ending', kind: 'ending', text: chapter.battles ?
      'The lantern guides the group back. They carry a lost thing with them.' : 'The meeting is recorded. The travelers can continue.' })
    scripts.set(chapter.id, { chapter: chapter.id, start: 'opening', entry: entry.id, nodes })
  }
  return scripts
}

const bad = (reason: string): never => { throw new Error('Invalid Lanternwell campaign: ' + reason) }
const obj = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : bad('expected record')
const array = (value: unknown, min: number, max: number): unknown[] =>
  Array.isArray(value) && value.length >= min && value.length <= max ? value : bad('invalid list length')
const text = (value: unknown): string =>
  typeof value === 'string' && value.trim() && value.length <= 800 ? value : bad('invalid text')
const id = (value: unknown): string =>
  typeof value === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) && value.length <= 128 ? value : bad('invalid ID')
const range = (value: unknown, lo: number, hi: number): number =>
  typeof value === 'number' && Number.isInteger(value) && value >= lo && value <= hi ? value : bad('invalid encounter value')
const style = (value: unknown): Style => STYLES.find(kind => kind === value) ?? bad('invalid attack style')

const element = (value: unknown): Element => ELEMENTS.find(kind => kind === value) ?? bad('invalid Bloom element')
const flagId = (value: unknown) => {
  if (typeof value !== 'string' || value.length > 220 || !/^[a-z0-9-]+:[a-z0-9-]+$/.test(value)) return bad('invalid chapter flag')
  return value
}

function parseNode(value: unknown): ChapterNode {
  const row = obj(value)
  const key = id(row.id)
  switch (row.kind) {
    case 'scene': return { id: key, kind: row.kind, next: id(row.next), ...(row.place === undefined ? {} : { place: id(row.place) }), lines: array(row.lines, 1, 40).map(value => {
      const line = obj(value)
      const cue = line.cue
      if (cue !== undefined && cue !== 'bloom' && cue !== 'charm' && cue !== 'name') bad('unknown story cue')
      return { text: text(line.text), speaker: line.speaker === undefined ? undefined : id(line.speaker),
        ...(line.speakerLabel !== undefined && { speakerLabel: text(line.speakerLabel) }),
        ...((cue === 'bloom' || cue === 'charm' || cue === 'name') && { cue }) }
    }) }
    case 'choice': return { id: key, kind: row.kind, prompt: text(row.prompt), options: array(row.options, 2, 6).map(value => {
      const option = obj(value)
      const stance = option.stance === 'guard' || option.stance === 'focus' ? option.stance : bad('invalid preparation')
      return { id: id(option.id), label: text(option.label), next: id(option.next), stance,
        ...(option.flag !== undefined && { flag: flagId(option.flag) }) }
    }) }
    case 'condition': return { id: key, kind: row.kind, flag: flagId(row.flag), yes: id(row.yes), no: id(row.no) }
    case 'camp': return { id: key, kind: row.kind, next: id(row.next) }
    case 'encounter': return { id: key, kind: row.kind, next: id(row.next), place: id(row.place),
      ...(row.arena === undefined ? {} : { arena: row.arena === 'surface' ? row.arena : bad('unknown encounter arena') }),
      ...(row.seats === undefined ? {} : { seats: range(row.seats, 1, 5) }),
      ...(row.rationGrade === undefined ? {} : { rationGrade: range(row.rationGrade, 1, 2) as HomeGrade }),
      fighters: array(row.fighters, 1, 5).map(value => {
        const fighter = obj(value)
        return { id: id(fighter.id), style: style(fighter.style), ...(fighter.element === undefined ? {} : { element: element(fighter.element) }) }
      }),
      enemies: array(row.enemies, 1, 5).map(value => {
        const enemy = obj(value)
        return { id: id(enemy.id), name: text(enemy.name), weak: style(enemy.weak), hp: range(enemy.hp, 1, 60),
          shield: range(enemy.shield, 1, 4), power: range(enemy.power, 1, 10),
          ...(enemy.element === undefined ? {} : { element: element(enemy.element) }) }
      }) }
    case 'ending': return { id: key, kind: row.kind, ...(row.text === undefined ? {} : { text: text(row.text) }) }
    default: return bad('unknown chapter node')
  }
}

function validateScript(catalog: LanternwellCatalog, chapter: LanternwellChapter, script: ChapterScript) {
  const entry = catalog.places.find(p => p.id === script.entry)
  const city = chapterCity(catalog, chapter)
  if (!entry || entry.area !== (city ?? 'lantern-house')) bad(chapter.id + ' → ' + script.entry + ': entry is outside the chapter context')
  if (chapter.battles && !city && entry?.kind !== 'well') bad(chapter.id + ' → ' + script.entry + ': Hollow chapters must start at the well or on the Road')
  if (script.sceneEntry && !catalog.places.some(place => place.id === script.sceneEntry)) bad(chapter.id + ': unknown scene entry')
  const declared = new Set(chapter.cast === 'any' ? catalog.people.map(person => person.id) : participants(chapter))
  const nodes = new Map(script.nodes.map(node => [node.id, node]))
  if (nodes.size !== script.nodes.length) bad('duplicate node')
  const opening = script.heroineOpening
  if (opening) {
    const heroine = catalog.people.find(person => person.id === opening.actor)
    const homeScene = (id: string) => {
      const node = nodes.get(id)
      const place = node?.kind === 'scene' && catalog.places.find(row => row.id === node.place)
      return place && catalog.areas.some(area => area.id === place.area &&
        (area.kind === 'quarter' || area.kind === 'farms' || area.kind === 'house'))
    }
    if (catalog.source !== 'accepted' || chapter.act !== 1 || chapter.kind !== 'bloom' || city ||
      !heroine || heroine.team !== chapter.team || chapter.leads.length !== 1 || chapter.leads[0] !== heroine.id ||
      chapter.needs.length || opening.attack !== script.start || opening.attack === opening.awakening ||
      !homeScene(opening.attack) || !homeScene(opening.awakening)) bad(chapter.id + ': invalid heroine opening')
  }
  const outcomes = new Map<string, number>()
  const active = new Set<string>()
  function visit(next: string): number {
    const memo = outcomes.get(next)
    if (memo !== undefined) return memo
    if (active.has(next)) bad(chapter.id + ' → ' + next + ': chapter node cycle')
    const node = nodes.get(next) ?? bad(chapter.id + ' → ' + next + ': unknown chapter node')
    active.add(next)
    let battles = 0
    if (node.kind === 'camp' && nodes.get(node.next)?.kind !== 'encounter') {
      bad(chapter.id + '/' + node.id + ' → ' + node.next + ': camp needs an encounter')
    }
    if (node.kind === 'scene' && node.place && !catalog.places.some(place => place.id === node.place)) bad('unknown scene place')
    const speaker = node.kind === 'scene' && node.lines.find(line => line.speaker && !declared.has(line.speaker))?.speaker
    if (speaker) bad(chapter.id + '/' + node.id + ' → ' + speaker + ': undeclared speaker')
    if (node.kind === 'encounter') {
      const place = catalog.places.find(p => p.id === node.place)
      const arena = catalog.areas.find(area => area.id === place?.area)
      if (node.arena === 'surface') {
        const hollow = catalog.areas.find(area => area.id === chapter.area)
        if (city || hollow?.kind !== 'hollow' || (arena?.kind !== 'quarter' && arena?.kind !== 'farms')) {
          bad(chapter.id + '/' + node.id + ' → ' + node.place + ': a surface breach needs a Home quarter or farm')
        }
      } else if (arena?.kind !== 'hollow' || arena.city !== city ||
        (catalog.areas.some(area => area.id === chapter.area && area.kind === 'hollow') && arena.id !== chapter.area)) {
        bad(chapter.id + '/' + node.id + ' → ' + node.place + ': encounter is outside its Hollow')
      }
      const fighters = new Set(node.fighters.map(fighter => fighter.id))
      const outsider = node.fighters.find(fighter => !declared.has(fighter.id))
      if (outsider) bad(chapter.id + '/' + node.id + ' → ' + outsider.id + ': illegal front fighter')
      if (node.seats !== undefined && node.seats > fighters.size) bad(chapter.id + '/' + node.id + ': not enough eligible fighters')
      if (fighters.size !== node.fighters.length) bad(chapter.id + '/' + node.id + ': duplicate front fighter')
      if (opening && (!fighters.has(opening.actor) || (node.seats ?? fighters.size) !== fighters.size)) {
        bad('an awakening front must include its heroine')
      }
      if (!opening && (chapter.kind === 'bloom' || chapter.kind === 'reckoning') &&
        (fighters.size !== 1 || !fighters.has(chapter.leads[0] ?? ''))) bad('personal front must use its lead')
      if (new Set(node.enemies.map(enemy => enemy.id)).size !== node.enemies.length) bad('duplicate enemy')
      battles = 1
    }
    if (node.kind === 'choice') {
      if (new Set(node.options.map(option => option.id)).size !== node.options.length) bad('duplicate choice')
      const counts = node.options.map(option => visit(option.next))
      battles = counts[0]!
      if (counts.some(count => count !== battles)) bad('branches disagree on the battle count')
    } else if (node.kind === 'condition') {
      battles = visit(node.yes)
      if (visit(node.no) !== battles) bad('conditions disagree on the battle count')
    } else if (node.kind !== 'ending') battles += visit(node.next)
    outcomes.set(next, battles)
    active.delete(next)
    return battles
  }
  if (visit(script.start) !== chapter.battles || outcomes.size !== nodes.size) bad('battle count or node reachability')
}

export function parseCampaign(value: unknown, catalog: LanternwellCatalog): NonNullable<LanternwellEdition['campaign']> {
  const input = obj(value)
  if (input.version !== 1) bad('unsupported script version')
  const graph = new Map(catalog.chapters.map(chapter => [chapter.id, chapter]))
  const scripts = array(input.scripts, 1, graph.size).map(value => {
    const row = obj(value)
    const opening = row.heroineOpening === undefined ? undefined : obj(row.heroineOpening)
    const script = { chapter: id(row.chapter), entry: id(row.entry), start: id(row.start), nodes: array(row.nodes, 1, 180).map(parseNode),
      ...(opening && { heroineOpening: { actor: id(opening.actor), attack: id(opening.attack), awakening: id(opening.awakening) } }),
      ...(row.sceneEntry === undefined ? {} : { sceneEntry: id(row.sceneEntry) }),
      ...(row.homeThread === undefined ? {} : { homeThread: text(row.homeThread) }) }
    const chapter = graph.get(script.chapter) ?? bad('script chapter not in foundation: ' + script.chapter)
    validateScript(catalog, chapter, script)
    return script
  })
  const openingActors = scripts.flatMap(script => script.heroineOpening ? [script.heroineOpening.actor] : [])
  if (new Set(openingActors).size !== openingActors.length) bad('duplicate heroine opening')
  const published = new Set(scripts.map(script => script.chapter))
  if (published.size !== scripts.length) bad('duplicate chapter script')
  for (const chapter of catalog.chapters) {
    if (!published.has(chapter.id)) continue
    const missing = chapter.needs.find(need => !published.has(need))
    if (missing) bad('release excludes a prerequisite script: ' + chapter.id + ' → ' + missing)
  }
  const flagOrigins = new Map<string, string>()
  for (const script of scripts) for (const node of script.nodes) {
    if (node.kind !== 'choice') continue
    for (const option of node.options) {
      if (!option.flag) continue
      if (!option.flag.startsWith(script.chapter + ':') || flagOrigins.has(option.flag)) bad('duplicate or unscoped flag ' + option.flag)
      flagOrigins.set(option.flag, script.chapter)
    }
  }
  for (const script of scripts) {
    const conditions = script.nodes.filter(node => node.kind === 'condition')
    if (!conditions.length) continue
    const reachable = new Set([script.chapter])
    const addNeeds = (key: string) => {
      for (const need of graph.get(key)?.needs ?? []) {
        if (!reachable.has(need)) { reachable.add(need); addNeeds(need) }
      }
    }
    addNeeds(script.chapter)
    for (const node of conditions) {
      const origin = flagOrigins.get(node.flag)
      if (!origin || !reachable.has(origin)) bad(script.chapter + ' cannot read flag ' + node.flag)
    }
  }
  const sceneIds = new Set<string>()
  const dates = input.dates === undefined ? undefined : array(input.dates, 0, catalog.people.length * 32).map((value): HomeDateScript => {
    const row = obj(value)
    const actor = id(row.actor)
    const route = row.id === undefined ? undefined : id(row.id)
    const place = id(row.place)
    if (!catalog.people.some(person => person.id === actor && person.romance)) bad('date actor ' + actor)
    const area = catalog.places.find(entry => entry.id === place)?.area
    if (area === undefined || !homeDateArea(catalog, area, route !== undefined)) {
      bad('date ' + actor + ' → ' + place + ': Home venue required')
    }
    if (route === undefined && (row.label !== undefined || row.story !== undefined)) bad('named date fields require a route ID')
    const story = row.story === undefined ? undefined : parseNamedDateStory(row.story, catalog, place, sceneIds)
    const daily = row.daily
    if (daily !== undefined && ((daily !== 'local' && daily !== 'evening') || !route || !story)) {
      bad('a daily date needs a named authored route and a Home window')
    }
    return { actor, place, minRomance: range(row.minRomance, 1, 10), invitation: text(row.invitation),
      accept: text(row.accept), decline: text(row.decline), ...(route !== undefined && { id: route, label: text(row.label) }),
      ...(story && { story }), ...(daily === 'local' || daily === 'evening' ? { daily } : {}) }
  })
  if (dates && new Set(dates.map(dateScope)).size !== dates.length) bad('duplicate Home date binding')
  const perks = input.perks === undefined ? undefined : array(input.perks, 0, catalog.people.length).map(value => {
    const row = obj(value)
    const actor = id(row.actor)
    if (!catalog.people.some(person => person.id === actor)) bad('perk actor ' + actor)
    const lines = obj(row.lines)
    return { actor, lines: Object.fromEntries(BOND_RANKS.map(rank => [rank, text(lines[rank])])) as Record<BondRank, string> }
  })
  if (perks && new Set(perks.map(entry => entry.actor)).size !== perks.length) bad('duplicate Home actor binding')
  const homeStories = input.homeStories === undefined ? undefined : parseHomeStories(input.homeStories, catalog, dates ?? [], sceneIds)
  for (const date of dates ?? []) {
    if (date.story && !homeStories?.some(story => story.actor === date.actor && story.courtship)) bad(dateScope(date) + ' needs courtship for an authored date')
  }
  const homeSchedules = input.homeSchedules === undefined ? undefined : parseHomeSchedules(input.homeSchedules, catalog)
  if (dates?.some(date => date.daily && (catalog.source !== 'accepted' || !homeSchedules?.some(row => row.actor === date.actor)))) {
    bad('daily dates require an accepted Home schedule')
  }
  const households = input.households === undefined ? undefined : parseHomeHouseholds(input.households, catalog, homeStories ?? [], sceneIds)
  const memories = input.memories === undefined ? undefined : parseHomeMemories(input.memories, catalog, homeStories ?? [], sceneIds)
  for (const story of homeStories ?? []) {
    if (!story.lifecycle?.ending) continue
    if (!story.lifecycle.wedding || !story.lifecycle.movingIn || !memories?.some(row =>
      row.actor === story.actor && row.track === 'spouse' && row.rank === 5)) {
      bad(story.actor + ' needs the wedding, move-in and exact spouse rank 5 memory for a personal ending')
    }
  }
  const opening = input.opening === undefined ? undefined : parseLanternwellOpening(input.opening, catalog)
  const presentation = input.presentation === undefined ? undefined :
    parseLanternwellPresentation(input.presentation, catalog, scripts, dates ?? [], homeStories, memories, households)
  return { version: 1, scripts, ...(dates && { dates }), ...(perks && { perks }), ...(presentation && { presentation }),
    ...(homeStories && { homeStories }), ...(homeSchedules && { homeSchedules }), ...(memories && { memories }), ...(households && { households }), ...(opening && { opening }) }
}

export function parseLanternwellEdition(value: unknown): LanternwellEdition {
  const catalog = parseLanternwellCatalog(value)
  const campaign = obj(value).campaign
  return campaign === undefined ? catalog : { ...catalog, campaign: parseCampaign(campaign, catalog) }
}

export function playableScripts(edition: LanternwellEdition) {
  if (edition.campaign) return new Map(edition.campaign.scripts.map(script => [script.chapter, script]))
  return edition.source === 'draft' || edition.source === 'rehearsal' ? createRehearsal(edition) : new Map<string, ChapterScript>()
}
