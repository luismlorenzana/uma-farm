import { isFarmBaseOutfit, type FarmBaseOutfit } from '../story/farm-base-art'
import type { HomeHousehold, HomeMemory, HomeStory } from './home-story'
import { homeDateScenes, homeHouseholdScenes, homeSceneTree, homeStoryScenes } from './home-story'
import type { ChapterScript } from './campaign'
import type { LanternwellCatalog } from './catalog'
import { dateScope, type HomeDateScript } from './social'

export const LANTERNWELL_ASSET_PATH = /^asset\.[a-f0-9]{64}\.webp$/
export const lanternwellAssetPath = (sha256: string) => 'asset.' + sha256 + '.webp'
export const LANTERNWELL_ASSET_LIMIT = 4 * 1024 * 1024

export interface LanternwellAsset { sha256: string; bytes: number }
export interface LanternwellPortraitLayer { base: string; expressions: Record<string, string> }
export interface LanternwellPortrait extends LanternwellPortraitLayer {
  actor: string
  outfits?: Partial<Record<FarmBaseOutfit, LanternwellPortraitLayer>>
}
interface OutfitBinding { outfit?: FarmBaseOutfit; expression?: string }
export type DateBeat = 'invitation' | 'accept' | 'decline'
export interface LanternwellAreaMap {
  area: string
  plate: string
  width: number
  height: number
  anchors: { place: string; x: number; y: number }[]
}

export interface LanternwellPresentation {
  version: 1
  assets: Record<string, LanternwellAsset>
  portraits: LanternwellPortrait[]
  master?: { version: string; artSha256: string }
  homeScenes?: ({ scene: string } & OutfitBinding)[]
  areaMaps?: LanternwellAreaMap[]
  places: { place: string; plate: string }[]
  scenes: ({ chapter: string; node: string; plate?: string; actor?: string } & OutfitBinding)[]
  dates: ({ actor: string; route?: string; beat: DateBeat; place?: string; plate?: string } & OutfitBinding)[]
  fronts: { chapter: string; node: string; fighters: Record<string, string>; foes: Record<string, string> }[]
}

const fail = (part: string): never => { throw new Error('Invalid Lanternwell standard presentation: ' + part) }
const record = (value: unknown, part: string) => value && typeof value === 'object' && !Array.isArray(value)
  ? value as Record<string, unknown> : fail(part)
const key = (value: unknown, part: string) => typeof value === 'string' && value.length <= 128 &&
  /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) ? value : fail(part)
const list = (value: unknown, part: string): unknown[] => value === undefined ? [] : Array.isArray(value) ? value : fail(part)
const optional = <T>(value: unknown, read: (value: unknown) => T) => value === undefined ? undefined : read(value)

function unique<T>(rows: T[], identify: (item: T) => string, part: string) {
  const ids = new Set<string>()
  for (const row of rows) {
    const id = identify(row)
    if (ids.has(id)) fail('duplicate ' + part + ' ' + id)
    ids.add(id)
  }
  return rows
}

export function isLanternwellWebp(data: Uint8Array) {
  return data.length >= 20 && data.length <= LANTERNWELL_ASSET_LIMIT &&
    String.fromCharCode(...data.subarray(0, 4)) === 'RIFF' && String.fromCharCode(...data.subarray(8, 12)) === 'WEBP' &&
    new DataView(data.buffer, data.byteOffset, data.byteLength).getUint32(4, true) === data.length - 8
}

export function parseLanternwellPresentation(value: unknown, catalog: LanternwellCatalog,
  scripts: ChapterScript[], dateScripts: HomeDateScript[], homeStories: HomeStory[] = [], memories: HomeMemory[] = [],
  households: HomeHousehold[] = []): LanternwellPresentation {
  const input = record(value, 'root')
  if (input.version !== 1) fail('version')
  const assets = Object.fromEntries(Object.entries(record(input.assets, 'assets')).map(([id, value]) => {
    const asset = record(value, 'asset ' + id)
    if (typeof asset.sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(asset.sha256) ||
      typeof asset.bytes !== 'number' || !Number.isSafeInteger(asset.bytes) ||
      asset.bytes < 20 || asset.bytes > LANTERNWELL_ASSET_LIMIT) return fail('asset ' + id)
    return [key(id, 'asset ID'), { sha256: asset.sha256, bytes: asset.bytes }]
  }))
  const used = new Set<string>()
  const assetKey = (value: unknown) => {
    const id = key(value, 'asset reference')
    if (!Object.hasOwn(assets, id)) fail('unknown asset ' + id)
    used.add(id)
    return id
  }
  const images = (value: unknown, part: string, allowed?: Set<string>) =>
    Object.fromEntries(Object.entries(value === undefined ? {} : record(value, part)).map(([id, item]) => {
      if (allowed && !allowed.has(id)) fail(part + ' ' + id)
      return [key(id, part), assetKey(item)]
    }))
  const person = (value: unknown) => {
    const actor = key(value, 'actor ID')
    if (!catalog.people.some(item => item.id === actor)) fail('unknown actor ' + actor)
    return actor
  }
  const venue = (value: unknown) => {
    const place = key(value, 'place ID')
    if (!catalog.places.some(item => item.id === place)) fail('unknown place ' + place)
    return place
  }
  const layer = (value: unknown): LanternwellPortraitLayer => {
    const row = record(value, 'portrait layer')
    return { base: assetKey(row.base), expressions: images(row.expressions, 'expression') }
  }
  const master = optional(input.master, value => {
    const row = record(value, 'master art pin')
    if (typeof row.version !== 'string' || !/^[a-f0-9]{12}$/.test(row.version) ||
      typeof row.artSha256 !== 'string' || !/^[a-f0-9]{64}$/.test(row.artSha256)) return fail('invalid master art pin')
    return { version: row.version, artSha256: row.artSha256 }
  })
  const portraits = unique(list(input.portraits, 'portraits').map((value): LanternwellPortrait => {
    const row = record(value, 'portrait')
    const outfits = optional(row.outfits, value => {
      if (!master) fail('outfits require the approved master art pin')
      return Object.fromEntries(Object.entries(record(value, 'outfits')).map(([outfit, item]) => {
        if (!isFarmBaseOutfit(outfit)) fail('unknown Farm outfit ' + outfit)
        return [outfit, layer(item)]
      }))
    })
    return { actor: person(row.actor), ...layer(row), ...(outfits && { outfits }) }
  }), row => row.actor, 'portrait')
  const binding = (actor: string | undefined, row: Record<string, unknown>): OutfitBinding => {
    const portrait = portraits.find(item => item.actor === actor)
    const outfit = optional(row.outfit, value => {
      if (!isFarmBaseOutfit(value) || !portrait?.outfits?.[value]) return fail('unknown outfit for ' + (actor ?? 'scene'))
      return value
    })
    const base = outfit ? portrait?.outfits?.[outfit] : portrait
    const expression = optional(row.expression, value => {
      const id = key(value, 'expression ID')
      if (!base || !Object.hasOwn(base.expressions, id)) fail('unknown expression ' + (actor ?? '') + '/' + id)
      return id
    })
    return { outfit, expression }
  }
  const sceneActors = new Map(homeStories.flatMap(story => homeStoryScenes(story).map(scene => [scene.id, story.actor] as const)))
  for (const date of dateScripts) {
    if (date.story) for (const scene of homeDateScenes(date.story)) sceneActors.set(scene.id, date.actor)
  }
  for (const memory of memories) {
    for (const scene of homeSceneTree(memory.scene)) sceneActors.set(scene.id, memory.actor)
  }
  for (const household of households) {
    for (const scene of homeHouseholdScenes(household)) sceneActors.set(scene.id, household.actor)
  }
  const homeScenes = optional(input.homeScenes, value => unique(list(value, 'Home art bindings').map(value => {
    const row = record(value, 'Home scene binding')
    const scene = key(row.scene, 'Home scene ID')
    const actor = sceneActors.get(scene) ?? fail('unknown Home scene ' + scene)
    return { scene, ...binding(actor, row) }
  }), row => row.scene, 'Home scene binding'))
  const areaMaps = optional(input.areaMaps, value => unique(list(value, 'area maps').map(item => {
    const row = record(item, 'area map')
    const area = key(row.area, 'map area')
    if (!catalog.areas.some(entry => entry.id === area)) return fail('unknown map area ' + area)
    const dimension = (value: unknown) => typeof value === 'number' && Number.isSafeInteger(value) && value > 0 && value <= 8192
      ? value : fail('invalid map dimensions')
    const coordinate = (value: unknown) => typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 1
      ? value : fail('invalid map anchor')
    const anchors = unique(list(row.anchors, 'map anchors').map(item => {
      const value = record(item, 'map anchor')
      return { place: venue(value.place), x: coordinate(value.x), y: coordinate(value.y) }
    }), anchor => anchor.place, 'map destination')
    if (!anchors.length || anchors.length > 32) return fail('invalid map destinations')
    return { area, plate: assetKey(row.plate), width: dimension(row.width), height: dimension(row.height), anchors }
  }), row => row.area, 'area map'))
  const places = unique(list(input.places, 'places').map(value => {
    const row = record(value, 'place binding')
    return { place: venue(row.place), plate: assetKey(row.plate) }
  }), row => row.place, 'place binding')
  const sceneNode = (row: Record<string, unknown>) => {
    const chapter = key(row.chapter, 'chapter ID')
    const node = key(row.node, 'node ID')
    const script = scripts.find(item => item.chapter === chapter)
    const step = script?.nodes.find(item => item.id === node)
    if (!step) return fail('unknown chapter node ' + chapter + '/' + node)
    return { chapter, node, step }
  }
  const scenes = unique(list(input.scenes, 'scenes').map(value => {
    const row = record(value, 'scene binding')
    const { chapter, node, step } = sceneNode(row)
    const actor = optional(row.actor, person)
    if (actor && (step.kind !== 'scene' || !step.lines.some(line => line.speaker === actor))) {
      fail('actor ' + actor + ' does not speak in ' + chapter + '/' + node)
    }
    return { chapter, node, plate: optional(row.plate, assetKey), actor, ...binding(actor, row) }
  }), row => row.chapter + '/' + row.node, 'scene binding')
  const dates = unique(list(input.dates, 'dates').map(value => {
    const row = record(value, 'date binding')
    const actor = person(row.actor)
    const route = optional(row.route, value => key(value, 'date route ID'))
    if (!dateScripts.some(item => item.actor === actor && item.id === route)) fail('date script missing for ' + dateScope({ actor, id: route }))
    const beat: DateBeat = row.beat === 'invitation' || row.beat === 'accept' || row.beat === 'decline' ? row.beat : fail('date beat')
    return { actor, beat, place: optional(row.place, venue), plate: optional(row.plate, assetKey), ...binding(actor, row),
      ...(route !== undefined && { route }) }
  }), row => dateScope({ actor: row.actor, id: row.route }) + '/' + row.beat, 'date binding')
  const fronts = unique(list(input.fronts, 'fronts').map(value => {
    const row = record(value, 'front binding')
    const { chapter, node, step } = sceneNode(row)
    if (step.kind !== 'encounter') return fail('encounter expected at ' + chapter + '/' + node)
    return { chapter, node,
      fighters: images(row.fighters, 'eligible fighter', new Set(step.fighters.map(fighter => fighter.id))),
      foes: images(row.foes, 'encounter foe', new Set(step.enemies.map(foe => foe.id))) }
  }), row => row.chapter + '/' + row.node, 'front binding')
  const unused = Object.keys(assets).find(id => !used.has(id))
  if (unused) fail('unbound asset ' + unused)
  return { version: 1, assets, portraits, places, scenes, dates, fronts, ...(areaMaps && { areaMaps }), ...(master && { master }), ...(homeScenes && { homeScenes }) }
}
