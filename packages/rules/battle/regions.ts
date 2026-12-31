// The Hollow's regions (docs/night.md, "The regions"): the home crossing's, a mirror for each of the five cities, and the deep,
// each three streets and a heart, made by hand (HR1). What's in them changes each night, from a seed. A region's places go by id:
// their names are the pack's (`place/hollow-<region>/<part>`), never the code's. Nor is a city named here. A city's mirror is the
// one its own two covens hold, so the game finds it from the coven women the city's chapters name in the pack.
import type { Lead } from './covens'
import { ELEMENTS, TWISTS, type Element } from './elements'
import { NIGHT } from './numbers'
import type { Pane } from './glass'
import type { KindId } from './kinds'
import { LOST, type Beat, type Lost, type Prop, type PropKind, type Spot, type StreetPlan } from './streets'

export const REGION_IDS = ['well', 'storm-steel', 'tide-dream', 'flame-radiance', 'shade-frost', 'gale-thorn', 'deep'] as const
export type RegionId = (typeof REGION_IDS)[number]
export interface Region {
  id: RegionId
  /** The city whose mirror this is, by its two covens: the outer one, then the inner. The well's and the deep have none. */
  covens?: readonly [Element, Element]
  /** How strong the place is (HR24): the gap between it and your lantern's rank is what changes a fight. */
  rank: number
  /** Three streets, then the heart. */
  streets: readonly StreetPlan[]
  /** What stands in the middle of the heart, and where whoever holds it waits. */
  landmark: PropKind
  holder: Spot
  /** The pane set in the second street's wall. */
  glass: Pane
  /** The kinds of lost thing that walk its streets (docs/foes.md, "The kinds"). */
  kinds: readonly KindId[]
}
/** A region's six places, the canon's, by what each is to a night: the way in, three streets, the heart, and camp. */
export const REGION_PLACES = ['way', 'street-1', 'street-2', 'street-3', 'heart', 'camp'] as const
export type RegionPlace = (typeof REGION_PLACES)[number]
/** The pack's place for one of a region's places, which has its name. */
export const placeOf = (region: RegionId, part: RegionPlace): string => `hollow-${region}/${part}`

const at = (kind: PropKind, x: number, z: number): Prop => ({ kind, at: [x, z] })
const beat = (id: string, from: Spot, to: Spot): Beat => ({ id, from, to })
/** The heart: two things either side of the way in, the landmark, and room round whoever holds it. */
const heart = (id: string, near: readonly [PropKind, PropKind], landmark: PropKind): StreetPlan =>
  ({ id, length: 26, out: 0, fights: [], beats: [], finds: [], props: [at(near[0], 5.5, -2.2), at(near[1], 5.5, 3), at(landmark, 21.5, -1.6)] })
const HOLDER: Spot = [16.4, 0.4]

/** The home crossing's, the gentlest: its market row, tram bend and café mile, as they've always been. */
const WELL: Region = {
  id: 'well', rank: 1, landmark: 'fountain', holder: HOLDER, glass: 'flame', kinds: ['blocker', 'sapper', 'flanker'],
  streets: [
    { id: 'row', length: 46, out: 2, fights: ['chain', 'quick'],
      props: [at('crates', 7, 2.4), at('stall', 12, -1.6), at('planter', 17, 1.2), at('stall', 22.5, 2.2), at('crates', 27, -1.9), at('table', 31.5, 1.4), at('stall', 36.5, -1.4), at('planter', 40.5, 2.6)],
      beats: [beat('a', [14.5, 1.6], [20, -1.6]), beat('b', [25, 0.2], [30, -0.4]), beat('c', [33.5, 2.8], [39, 0.6])],
      finds: [[9.5, 3.6], [24, -2.8], [34, -2.8]], doors: [[15.5, -3], [20, -3], [30.5, -3]], stop: { kind: 'shy', at: [9, -2.7] }, lamp: [43.5, -0.4] },
    { id: 'bend', length: 50, out: 2, fights: ['glass', 'hunt'],
      props: [at('planter', 6, -1.8), at('postbox', 9.5, 2.6), at('tram', 17, 0.4), at('crates', 24.5, 2.6), at('table', 28.5, -1.4), at('table', 31.6, 1.8), at('planter', 36, -2), at('crates', 40, 1)],
      beats: [beat('a', [8.4, -2.9], [12.6, -2.1]), beat('b', [25.8, 0.2], [34, 0.2]), beat('c', [38, -0.6], [42.6, -2])],
      finds: [[17.5, 3.4], [30, 3.6], [38.2, 3.4]], doors: [[22, -3], [33, -3], [42.5, -3]], glass: [17, -2.9], stop: { kind: 'tram', at: [13.4, 2.4] }, lamp: [47.5, 0.2] },
    { id: 'steps', length: 48, out: 2, fights: ['chain', 'glass', 'hunt'],
      props: [at('stall', 7.5, 0.6), at('planter', 13, 2.8), at('planter', 13, -2.2), at('crates', 18.6, 0.4), at('table', 20.6, -2.2), at('table', 26, 2.2), at('postbox', 30.4, -0.2), at('stall', 35.5, 1.8), at('planter', 39.5, -1.8)],
      beats: [beat('a', [10.6, -1.4], [16, 0.4]), beat('b', [21.4, 0.3], [28, 0.1]), beat('c', [32.4, -1.4], [38, -0.4])],
      finds: [[15.6, 3.6], [22, 3.4], [33.4, -2.9]], doors: [[10, -3], [24, -3], [37, -3]], stop: { kind: 'table', at: [26, 3.7] }, lamp: [45.5, 0] },
    { id: 'square', length: 26, out: 0, fights: [], beats: [], finds: [],
      props: [at('planter', 5.5, -2.2), at('planter', 5.5, 3), at('fountain', 21.5, -1.6)] },
  ],
}

/** The first city's mirror: strongboxes along the street, and a vault door in the heart. */
const STORM_STEEL: Region = {
  id: 'storm-steel', covens: ['storm', 'steel'], rank: 18, landmark: 'vault', holder: HOLDER, glass: 'dream', kinds: ['relay', 'tempo', 'blocker'],
  streets: [
    { id: 'storm-steel-1', length: 48, out: 2, fights: ['chain', 'quick'],
      props: [at('postbox', 6, 2.6), at('strongbox', 10, -1.8), at('tram', 19, 0.4), at('crates', 27, 2.6), at('strongbox', 30.5, -1.9), at('table', 34.5, 1.6), at('postbox', 38, -2.2), at('crates', 42, 2.4)],
      beats: [beat('a', [11.5, 0.6], [13.2, 2.8]), beat('b', [24.6, -0.4], [33, -0.4]), beat('c', [38.5, 0.4], [43, -1.2])],
      finds: [[8, 3.6], [25, -2.9], [36, 3.5]], doors: [[15.5, -3], [27, -3], [40.5, -3]], stop: { kind: 'tram', at: [14.2, 2.6] }, lamp: [45.5, 0] },
    { id: 'storm-steel-2', length: 50, out: 2, fights: ['glass', 'hunt'],
      props: [at('crates', 6.5, -2), at('strongbox', 11, 2.4), at('table', 15.5, -1.4), at('table', 19, 1.8), at('postbox', 24, -2.3), at('strongbox', 28.5, 1.2), at('crates', 33, -1.6), at('table', 37.5, 2.2), at('strongbox', 42, -1.8)],
      beats: [beat('a', [8.6, 0.4], [13.4, -0.2]), beat('b', [21.5, 0], [26.5, -0.4]), beat('c', [35, 0.2], [40, 0.4])],
      finds: [[9, 3.6], [30.5, -2.9], [44, 3.5]], doors: [[13, -3], [26.5, -3], [39.5, -3]], glass: [22, -2.9], stop: { kind: 'table', at: [19, 3.7] }, lamp: [47.5, 0.2] },
    { id: 'storm-steel-3', length: 46, out: 2, fights: ['chain', 'glass', 'hunt'],
      props: [at('strongbox', 7, 0.6), at('postbox', 12.5, 2.8), at('crates', 13, -2.2), at('table', 19, 2.2), at('strongbox', 23.5, -0.6), at('crates', 29, 2.4), at('postbox', 33, -2.2), at('strongbox', 37.5, 1.4), at('table', 41, -1.6)],
      beats: [beat('a', [10.4, -0.6], [16.4, 0.2]), beat('b', [20.4, -2.4], [26.6, -2.6]), beat('c', [31, 0.4], [35.4, -0.2])],
      finds: [[16, 3.6], [26.4, 3.6], [39.5, 3.6]], doors: [[16, -3], [27, -3], [39, -3]], stop: { kind: 'shy', at: [9.5, -2.7] }, lamp: [43.5, -0.4] },
    heart('storm-steel-heart', ['crates', 'postbox'], 'vault'),
  ],
}

/** The second: bollards along the edge, and a stage in the heart. */
const TIDE_DREAM: Region = {
  id: 'tide-dream', covens: ['tide', 'dream'], rank: 24, landmark: 'stage', holder: HOLDER, glass: 'steel', kinds: ['sweeper', 'dimmer', 'stalker'],
  streets: [
    { id: 'tide-dream-1', length: 50, out: 2, fights: ['chain', 'quick'],
      props: [at('bollard', 6.5, 2.6), at('crates', 10.5, -1.8), at('table', 15, 1.8), at('bollard', 19.5, -2.4), at('table', 23, 2.2), at('crates', 27.5, -1.8), at('bollard', 31, 2.6), at('table', 35.5, -1.6), at('bollard', 40, 1.4), at('crates', 44, -2)],
      beats: [beat('a', [8.4, 0.2], [13, -0.2]), beat('b', [17, -0.2], [25.4, 0]), beat('c', [33, 0.4], [38.5, -0.2])],
      finds: [[8.5, -2.9], [21, 3.6], [33.5, -2.9]], doors: [[12.5, -3], [25, -3], [41.5, -3]], stop: { kind: 'table', at: [15, 3.7] }, lamp: [47.5, 0] },
    { id: 'tide-dream-2', length: 48, out: 2, fights: ['glass', 'hunt'],
      props: [at('crates', 7, 2.4), at('bollard', 11.5, -2), at('table', 16, 1.6), at('bollard', 20, 2.8), at('crates', 23.5, -1.8), at('table', 28, 2.2), at('bollard', 32, -1.2), at('crates', 36.5, 2.6), at('table', 40.5, -1.8)],
      beats: [beat('a', [13.6, -0.6], [18.6, -0.4]), beat('b', [25.8, 0], [30.4, 0.4]), beat('c', [34, 0.2], [39, 0.6])],
      finds: [[13.5, 3.6], [21.5, -3], [38.5, 3.6]], doors: [[17, -3], [30, -3], [43, -3]], glass: [26, -2.9], stop: { kind: 'shy', at: [9, -2.8] }, lamp: [45.5, 0.2] },
    { id: 'tide-dream-3', length: 52, out: 2, fights: ['chain', 'glass', 'hunt'],
      props: [at('table', 6, -2), at('bollard', 9.5, 2.6), at('tram', 18, 0.4), at('bollard', 25, -2.4), at('crates', 28.5, 2.2), at('table', 32.5, -1.6), at('bollard', 36, 2.8), at('crates', 40, -1.6), at('table', 44.5, 2)],
      beats: [beat('a', [8, -0.4], [12, -2.6]), beat('b', [26.6, -0.2], [34.5, 0.4]), beat('c', [38, 0.8], [42.5, -0.2])],
      finds: [[16, 3.6], [30.5, -2.9], [46, -2.8]], doors: [[22, -3], [34, -3], [47, -3]], stop: { kind: 'tram', at: [13.2, 2.6] }, lamp: [49.5, 0] },
    heart('tide-dream-heart', ['bollard', 'bollard'], 'stage'),
  ],
}

/** The third: machines nobody plays, and a chimney in the heart. */
const FLAME_RADIANCE: Region = {
  id: 'flame-radiance', covens: ['flame', 'radiance'], rank: 29, landmark: 'flue', holder: HOLDER, glass: 'shade', kinds: ['drainer', 'mender', 'slower'],
  streets: [
    { id: 'flame-radiance-1', length: 46, out: 2, fights: ['chain', 'quick'],
      props: [at('machine', 6.5, 2.4), at('crates', 11, -1.8), at('table', 15.5, 2), at('machine', 20, -2.2), at('machine', 22, -2.2), at('table', 26, 1.4), at('crates', 31, -1.6), at('machine', 35, 2.6), at('table', 39.5, -1.4)],
      beats: [beat('a', [12.6, 0.2], [18, -0.2]), beat('b', [24, -0.6], [29, -0.2]), beat('c', [33.2, 0.2], [37.6, 0.8])],
      finds: [[9, -2.9], [24, 3.5], [37.5, -2.9]], doors: [[14, -3], [27.5, -3], [42, -3]], stop: { kind: 'shy', at: [9.5, 2.9] }, lamp: [43.5, -0.2] },
    { id: 'flame-radiance-2', length: 50, out: 2, fights: ['glass', 'hunt'],
      props: [at('table', 7, -1.8), at('machine', 11.5, 2.6), at('crates', 15, -2), at('table', 19.5, 1.8), at('machine', 24, -2.4), at('machine', 26, -2.4), at('table', 30, 2.2), at('crates', 34.5, -1.6), at('machine', 39, 2.4), at('crates', 43, -2)],
      beats: [beat('a', [9, 0.4], [13.4, 0]), beat('b', [22, 0], [28, -0.2]), beat('c', [36.5, 0], [41, 0.2])],
      finds: [[9.5, 3.6], [32.5, -2.9], [45, 3.5]], doors: [[17.5, -3], [29, -3], [41, -3]], glass: [21.5, -2.9], stop: { kind: 'table', at: [19.5, 3.7] }, lamp: [47.5, 0.2] },
    { id: 'flame-radiance-3', length: 48, out: 2, fights: ['chain', 'glass', 'hunt'],
      props: [at('crates', 6.5, 2.4), at('machine', 10, -2.2), at('tram', 18.5, 0.4), at('machine', 26, 2.6), at('table', 29.5, -1.6), at('crates', 33.5, 2.2), at('machine', 37.5, -2), at('table', 41.5, 1.8)],
      beats: [beat('a', [8.5, 0.6], [12.4, -0.6]), beat('b', [24.6, -0.4], [31.6, 0.2]), beat('c', [35.6, 0.2], [39.6, -0.2])],
      finds: [[16.5, 3.6], [27.5, -2.9], [44, 3.4]], doors: [[22.5, -3], [33, -3], [43, -3]], stop: { kind: 'tram', at: [13.8, 2.6] }, lamp: [45.5, 0] },
    heart('flame-radiance-heart', ['machine', 'machine'], 'flue'),
  ],
}

/** The fourth: snow banked against everything, and a stair in the heart. */
const SHADE_FROST: Region = {
  id: 'shade-frost', covens: ['shade', 'frost'], rank: 33, landmark: 'stair', holder: HOLDER, glass: 'radiance', kinds: ['marker', 'breaker', 'flanker'],
  streets: [
    { id: 'shade-frost-1', length: 48, out: 2, fights: ['chain', 'quick'],
      props: [at('drift', 6, -2.4), at('postbox', 9.5, 2.6), at('tram', 17.5, 0.4), at('drift', 25, 2.6), at('crates', 28.5, -1.8), at('table', 33, 2), at('drift', 37, -2.2), at('postbox', 41, 2.4)],
      beats: [beat('a', [7.5, 0.4], [11.4, -1.2]), beat('b', [24, -0.4], [31, 0]), beat('c', [35, 0.4], [40, -0.4])],
      finds: [[8, -2.9], [22.5, 3.6], [35, -2.9]], doors: [[12, -3], [26.5, -3], [43, -3]], stop: { kind: 'tram', at: [12.8, 2.6] }, lamp: [45.5, -0.2] },
    { id: 'shade-frost-2', length: 46, out: 2, fights: ['glass', 'hunt'],
      props: [at('crates', 6.5, -2), at('drift', 11, 2.6), at('table', 15, -1.6), at('postbox', 19, 2.6), at('drift', 23.5, -2.2), at('table', 28, 2), at('crates', 32, -1.8), at('drift', 36.5, 2.4), at('postbox', 40.5, -2)],
      beats: [beat('a', [12.4, 0], [17.2, 0.2]), beat('b', [21, 0.4], [26, -0.2]), beat('c', [34, 0], [38.6, -0.2])],
      finds: [[13, 3.6], [30, 3.6], [43, 2.8]], doors: [[17.5, -3], [30, -3], [38, -3]], glass: [26, -2.9], stop: { kind: 'shy', at: [9, -2.9] }, lamp: [43.5, 0.2] },
    { id: 'shade-frost-3', length: 50, out: 2, fights: ['chain', 'glass', 'hunt'],
      props: [at('postbox', 6.5, 2.6), at('drift', 10, -2.2), at('table', 14.5, 2), at('crates', 18.5, -1.6), at('table', 23, 2.2), at('drift', 27.5, -2.4), at('crates', 31.5, 2.4), at('table', 36, -1.4), at('drift', 40.5, 2.4), at('postbox', 44, -2)],
      beats: [beat('a', [8.5, 0.2], [12.4, 0]), beat('b', [16.4, 0.4], [25.6, 0]), beat('c', [33.6, 0.4], [38.4, -0.2])],
      finds: [[12, -2.9], [29.5, 3.6], [42.5, -2.8]], doors: [[16, -3], [25, -3], [38.5, -3]], stop: { kind: 'table', at: [23, 3.8] }, lamp: [47.5, 0] },
    heart('shade-frost-heart', ['drift', 'postbox'], 'stair'),
  ],
}

/** The fifth: hedges in flower, and a rotunda in the heart. */
const GALE_THORN: Region = {
  id: 'gale-thorn', covens: ['gale', 'thorn'], rank: 37, landmark: 'rotunda', holder: HOLDER, glass: 'gale', kinds: ['swinger', 'pair', 'tempo'],
  streets: [
    { id: 'gale-thorn-1', length: 48, out: 2, fights: ['chain', 'quick'],
      props: [at('planter', 6, 2.6), at('hedge', 11, -2.2), at('table', 16, 1.8), at('planter', 20, -1.8), at('stall', 24.5, 2.2), at('hedge', 30, -2.2), at('table', 35, 1.6), at('planter', 39, -2), at('hedge', 43, 2.6)],
      beats: [beat('a', [8, 0], [13.8, 0.4]), beat('b', [22, -0.4], [27.6, -0.2]), beat('c', [33, -0.4], [37.4, 0])],
      finds: [[8.5, -2.9], [27, 3.5], [41, -2.9]], doors: [[14.5, -3], [26, -3], [37, -3]], stop: { kind: 'table', at: [16, 3.7] }, lamp: [45.5, -0.4] },
    { id: 'gale-thorn-2', length: 50, out: 2, fights: ['glass', 'hunt'],
      props: [at('stall', 7, -1.8), at('planter', 11.5, 2.6), at('tram', 19, 0.4), at('hedge', 27, 2.6), at('table', 30.5, -1.6), at('planter', 34.5, 2.4), at('hedge', 39, -2.2), at('table', 43.5, 1.8)],
      beats: [beat('a', [9.8, 0.2], [12.6, -1.4]), beat('b', [25, -0.6], [32.8, 0.2]), beat('c', [36.6, 0.2], [41, 0])],
      finds: [[17, 3.6], [32.5, -2.9], [46, -2.8]], doors: [[11, -3], [26, -3], [42, -3]], glass: [23.5, -2.9], stop: { kind: 'tram', at: [14.4, 2.6] }, lamp: [47.5, 0.2] },
    { id: 'gale-thorn-3', length: 46, out: 2, fights: ['chain', 'glass', 'hunt'],
      props: [at('hedge', 7, 2.6), at('table', 11, -1.8), at('planter', 15, 2.4), at('stall', 19.5, -1.8), at('hedge', 24.5, 2.4), at('planter', 28.5, -2), at('table', 32.5, 2), at('hedge', 37, -2.2), at('planter', 41, 2.6)],
      beats: [beat('a', [12.6, 0.2], [17, -0.2]), beat('b', [22, 0.2], [26.6, -0.2]), beat('c', [30.5, -0.2], [35.2, 0.4])],
      finds: [[13, -2.9], [26.5, 3.6], [39, -2.9]], doors: [[15.5, -3], [26.5, -3], [34, -3]], stop: { kind: 'shy', at: [9, -2.9] }, lamp: [43.5, -0.4] },
    heart('gale-thorn-heart', ['hedge', 'planter'], 'rotunda'),
  ],
}

/** The deep, under them all: shelves of boxes, and a bell in the heart. It opens where the story says (slice 3). */
const DEEP: Region = {
  id: 'deep', rank: 41, landmark: 'bell', holder: HOLDER, glass: 'tide', kinds: ['leech', 'marker', 'drainer', 'stalker'],
  streets: [
    { id: 'deep-1', length: 46, out: 2, fights: ['chain', 'quick'],
      props: [at('shelf', 7, 2.6), at('crates', 11, -1.8), at('table', 15.5, 2), at('shelf', 20, -2.2), at('postbox', 24, 2.4), at('crates', 28, -1.6), at('table', 32.5, 2.2), at('shelf', 37, -2), at('table', 41, 1.6)],
      beats: [beat('a', [12.8, 0.4], [18, -0.2]), beat('b', [22, 0], [26.4, 0.2]), beat('c', [30.2, 0], [35, -0.2])],
      finds: [[9, 3.6], [26, -2.9], [39, -2.9]], doors: [[14, -3], [24, -3], [33, -3]], stop: { kind: 'shy', at: [9, -2.8] }, lamp: [43.5, -0.4] },
    { id: 'deep-2', length: 50, out: 2, fights: ['glass', 'hunt'],
      props: [at('table', 6.5, -2), at('shelf', 10.5, 2.6), at('tram', 18.5, 0.4), at('shelf', 26.5, 2.6), at('crates', 30, -1.8), at('table', 34.5, 2), at('shelf', 38.5, -2.2), at('crates', 42.5, 2.2)],
      beats: [beat('a', [8.6, 0.6], [12.4, -1]), beat('b', [24.6, -0.4], [32.4, 0]), beat('c', [36.4, 0.2], [40.4, 0])],
      finds: [[16.5, 3.6], [28, -2.9], [45, -2.8]], doors: [[10, -3], [27, -3], [41, -3]], glass: [23, -2.9], stop: { kind: 'tram', at: [13.8, 2.6] }, lamp: [47.5, 0.2] },
    { id: 'deep-3', length: 48, out: 2, fights: ['chain', 'glass', 'hunt'],
      props: [at('crates', 6.5, 2.4), at('shelf', 10, -2.2), at('table', 14, 1.8), at('postbox', 18, -2.2), at('table', 22.5, 2.2), at('shelf', 27, -2), at('crates', 31, 2.2), at('table', 35.5, -1.6), at('shelf', 40, 2.4)],
      beats: [beat('a', [8.4, 0.2], [12, 0]), beat('b', [16, 0.2], [25, -0.2]), beat('c', [29, 0], [33.6, 0.4])],
      finds: [[12, -2.9], [29, 3.6], [42, -2.8]], doors: [[16, -3], [25, -3], [38.5, -3]], stop: { kind: 'table', at: [22.5, 3.8] }, lamp: [45.5, 0] },
    heart('deep-heart', ['shelf', 'postbox'], 'bell'),
  ],
}

/** Who holds a city's mirror by night, in turn (docs/foes.md, "Who meets whom"): its outer coven's Lieutenant, then its inner
 * coven's; once that city's op is won, its outer coven's Herald, then its inner coven's. The Queens are the story's (Act IV). Each
 * is unnamed until the pack names her (slice 3): her coven and her rank are all she is here. Null where nobody's left to hold it,
 * and undefined in the home crossing's and the deep, which keep the rules' own coven woman. */
export function holderOf(region: RegionId, freed: number, op = false): Lead | null | undefined {
  // The deep's heart (docs/night.md, "The deep"): a Queen, of another coven each time one is freed, in the rules' own plain words.
  if (region === 'deep') return { slot: '', coven: DEEP_COVENS[freed % DEEP_COVENS.length]!, rank: 'queen' }
  const covens = REGIONS[region].covens
  if (!covens) return undefined
  const ranks = op ? (['lieutenant', 'herald'] as const) : (['lieutenant'] as const), all = ranks.flatMap(rank => covens.map(coven => ({ slot: '', coven, rank })))
  return all[freed] ?? null
}

export const REGIONS: Readonly<Record<RegionId, Region>> ={ well: WELL, 'storm-steel': STORM_STEEL, 'tide-dream': TIDE_DREAM, 'flame-radiance': FLAME_RADIANCE, 'shade-frost': SHADE_FROST, 'gale-thorn': GALE_THORN, deep: DEEP }
export const isRegion = (id: unknown): id is RegionId => (REGION_IDS as readonly unknown[]).includes(id)
/** The five cities' mirrors. */
export const MIRROR_IDS = REGION_IDS.filter(id => REGIONS[id].covens)
/** Every coven, the outer then the inner of each city's mirror: who holds the deep's heart, in turn. */
const DEEP_COVENS = MIRROR_IDS.flatMap(id => REGIONS[id].covens!)
/** The deep opens from the courtyard well once every city's mirror is clear: all four of its coven women freed, its two
 * Lieutenants and, after its op, its two Heralds (docs/night.md, "The deep"). */
/** A save with every city's mirror clear, as the deep needs: for tests and the simulator. */
export const CLEAR_MIRRORS: Readonly<Record<string, number>> = Object.fromEntries(MIRROR_IDS.map(id => [id, 2 * REGIONS[id].covens!.length]))
export const deepOpen = (mirrors: Partial<Record<string, number>> | undefined): boolean => MIRROR_IDS.every(id => (mirrors?.[id] ?? 0) >= 2 * REGIONS[id].covens!.length)
/** The mirror held by a city whose covens include this one. */
export const mirrorOf = (coven: Element): RegionId | undefined => REGION_IDS.find(id => REGIONS[id].covens?.includes(coven))

/** The home crossing's streets, as every night had them before there were regions. */
export const REGION: readonly StreetPlan[] = WELL.streets
/** Where the coven woman waits, in the home crossing's heart. */
export const HERALD_AT: Spot = WELL.holder
/** The pane in the home crossing's wall. */
export const WALL_GLASS = WELL.glass

export interface Out { id: string; beat: Beat; fight: string; seed: number }
export interface Tonight { out: Out[]; find: { id: Lost; at: Spot } | null; glass: Spot | null; door: Spot | null }

const mixed = (seed: number, salt: number) => { let a = (seed ^ Math.imul(salt + 1, 0x9e3779b9)) >>> 0; a = Math.imul(a ^ (a >>> 15), 1 | a); a = (a + Math.imul(a ^ (a >>> 7), 61 | a)) ^ a; return ((a ^ (a >>> 14)) >>> 0) / 4294967296 }
/** What's in one street tonight. The same seed always gives the same night, and the home crossing's are as they always were. */
export function tonight(seed: number, street: number, region: RegionId = 'well'): Tonight {
  const plan = REGIONS[region].streets[street]!, salt = street * 100 + REGION_IDS.indexOf(region) * 1000, roll = (n: number) => mixed(seed, salt + n)
  const beats = plan.beats.map((one, i) => ({ one, r: roll(i) })).sort((a, b) => a.r - b.r).slice(0, plan.out).map(({ one }) => one).sort((a, b) => a.from[0] - b.from[0])
  const first = Math.floor(roll(20) * plan.fights.length)
  return {
    out: beats.map((one, i) => ({ id: one.id, beat: one, fight: plan.fights[(first + i) % plan.fights.length]!, seed: 1 + Math.floor(roll(30 + i) * 2 ** 30) })),
    find: plan.finds.length ? { id: LOST[street]!, at: plan.finds[Math.floor(roll(40) * plan.finds.length)]! } : null,
    glass: plan.glass ?? null,
    door: plan.doors?.length ? plan.doors[Math.floor(roll(50) * plan.doors.length)]! : null,
  }
}

/** The home crossing's square tonight (docs/night.md, "The well's square, and the run"): the rules' own coven woman, unnamed, of a
 * coven dealt from the night's seed and never last night's, a Lieutenant until the lantern's rank reaches NIGHT.square.herald and a
 * Herald from there, with one twist of her own. */
export function squareTonight(seed: number, rank: number, last?: Element): Lead {
  const n = (Math.imul(Math.abs(Math.trunc(seed)) ^ 0x5bd1e995, 2654435761) >>> 0) % 997
  const first = ELEMENTS[n % ELEMENTS.length]!, coven = first === last ? ELEMENTS[(n + 1) % ELEMENTS.length]! : first
  return { slot: '', coven, rank: rank >= NIGHT.square.herald ? 'herald' : 'lieutenant', twist: TWISTS[Math.floor(n / ELEMENTS.length) % TWISTS.length]! }
}
