import { describe, expect, it } from 'vitest'
import { FIVE, PANES } from '../sim/five'
import { encounter } from './encounters'
import { NUMBERS } from './numbers'
import { HERALD_AT, REGION, REGION_IDS, REGIONS, tonight } from './regions'
import { atLamp, canFlash, coax, hear, hidden, LOST, planNow, prowl, push, SOLID, sees, startBeat, touched, type Beat, type Prowler, type Spot, type StreetPlan, type Walker } from './streets'

const N = NUMBERS.streets, OPEN: StreetPlan = { id: 'row', length: 60, props: [], beats: [], out: 0, fights: [], finds: [] }
const you = (x: number, z: number, raised = false, dx = 0, dz = 0): Walker => ({ x, z, dx, dz, raised })
const thing = (change: Partial<Prowler> = {}): Prowler => ({ x: 20, z: 0, dx: -1, dz: 0, mood: 'stroll', t: 0, leg: 0, ...change })
const BEAT: Beat = { id: 'a', from: [16, 0], to: [24, 0] }
const run = (plan: StreetPlan, beat: Beat, one: Prowler, at: Walker, seconds: number) => { for (let t = 0; t < seconds; t += 0.05) one = prowl(plan, beat, one, at, 0.05); return one }
/** Every street of every region, by where it is. */
const ALL = REGION_IDS.flatMap(region => REGIONS[region].streets.map((plan, street) => ({ region, street, plan })))
/** Every half step you could take from the way in. */
function walkable(plan: StreetPlan): (spot: Spot) => boolean {
  const seen = new Set<string>(), queue: Spot[] = [[1.4, 0.4]], key = ([x, z]: Spot) => Math.round(x * 2) + ',' + Math.round(z * 2)
  while (queue.length) {
    const [x, z] = queue.pop()!
    for (const [dx, dz] of [[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]] as const) { const to = push(plan, x + dx, z + dz); if (Math.hypot(to[0] - x, to[1] - z) < 0.9 && !seen.has(key(to))) { seen.add(key(to)); queue.push(to) } }
  }
  const spots = [...seen].map(one => one.split(',').map(n => Number(n) / 2) as [number, number])
  return ([x, z]) => spots.some(([a, b]) => Math.hypot(a - x, b - z) < N.pick * 0.8)
}

describe('the regions', () => {
  it('are the canon\'s seven: the home crossing\'s, a mirror for each city held by its own two covens, and the deep', () => {
    expect(REGION_IDS).toHaveLength(7)
    const covens = REGION_IDS.flatMap(id => REGIONS[id].covens ?? [])
    expect(new Set(covens).size).toBe(10); expect(covens).toHaveLength(10)
    expect(REGIONS.well.covens).toBeUndefined(); expect(REGIONS.deep.covens).toBeUndefined()
  })
  it('each have three streets and a heart of their own, and a rank, the home crossing\'s the gentlest', () => {
    const ids = ALL.map(one => one.plan.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of REGION_IDS) {
      const { streets, rank, landmark, holder } = REGIONS[id]
      expect(streets, id).toHaveLength(4)
      expect(streets.slice(0, 3).every(plan => plan.lamp && plan.out === 2 && plan.finds.length && plan.doors?.length && plan.stop), id).toBe(true)
      expect(streets.slice(0, 3).map(plan => plan.stop!.kind).sort(), id).toEqual(['shy', 'table', 'tram'])
      expect(streets.filter(plan => plan.glass), id).toHaveLength(1)
      // The tram's bell needs a tram.
      for (const plan of streets) if (plan.stop?.kind === 'tram') expect(plan.props.some(one => one.kind === 'tram'), plan.id).toBe(true)
      expect(streets[3]!.props.some(one => one.kind === landmark), id).toBe(true)
      expect(SOLID[landmark]).toBeDefined()
      expect(rank).toBeGreaterThanOrEqual(1)
      expect(Math.hypot(...holder), id).toBeGreaterThan(0)
    }
    expect(REGION_IDS.map(id => REGIONS[id].rank)).toEqual([...REGION_IDS.map(id => REGIONS[id].rank)].sort((a, b) => a - b))
    expect(REGIONS.well.rank).toBe(1)
  })
  it('keeps the home crossing\'s as every night had it', () => {
    expect(REGION).toBe(REGIONS.well.streets); expect(HERALD_AT).toEqual([16.4, 0.4]); expect(REGIONS.well.glass).toBe('flame')
    expect(REGION.map(plan => plan.id)).toEqual(['row', 'bend', 'steps', 'square'])
    expect(tonight(7, 1)).toEqual(tonight(7, 1, 'well'))
  })
})

describe('the streets', () => {
  it('can all be walked, in every region, from the way in to the lamp and to everything in them', () => {
    for (const { region, plan } of ALL) {
      const reach = walkable(plan)
      for (const spot of [...plan.finds, ...(plan.doors ?? []), ...(plan.glass ? [plan.glass] : []), ...(plan.lamp ? [plan.lamp] : []), ...(plan.stop ? [plan.stop.at] : []), ...plan.beats.flatMap(one => [one.from, one.to])]) expect(reach(spot), `${region} ${plan.id} ${spot}`).toBe(true)
    }
    // And whoever holds the heart can be walked up to.
    for (const id of REGION_IDS) expect(walkable(REGIONS[id].streets[3]!)(REGIONS[id].holder), id).toBe(true)
  })
  it('has lost things that walk their whole beat and never get stuck', () => {
    for (const { plan } of ALL) for (const beat of plan.beats) {
      let one = startBeat(beat), far = 0, near = 0
      for (let t = 0; t < 90; t += 0.05) {
        one = prowl(plan, beat, one, you(-50, 0), 0.05)
        if (Math.hypot(one.x - beat.to[0], one.z - beat.to[1]) < 0.3) far++
        if (far && Math.hypot(one.x - beat.from[0], one.z - beat.from[1]) < 0.3) near++
      }
      expect(far && near, `${plan.id} ${beat.id}`).toBeTruthy()
    }
  })
  it('changes from night to night, and never within one', () => {
    for (const region of REGION_IDS) {
      const nights = Array.from({ length: 40 }, (_, seed) => JSON.stringify([0, 1, 2].map(street => tonight(seed, street, region))))
      expect(new Set(nights).size, region).toBeGreaterThan(30)
      expect(JSON.stringify([0, 1, 2].map(street => tonight(7, street, region)))).toBe(nights[7])
      for (let seed = 0; seed < 40; seed++) for (const street of [0, 1, 2]) {
        const { out, find } = tonight(seed, street, region)
        expect(out).toHaveLength(2); expect(out[0]!.fight).not.toBe(out[1]!.fight); expect(find?.id).toBe(LOST[street])
        // Nobody to go again on is no fight at all (HR33).
        for (const one of out) expect(encounter(one.fight, { heroes: FIVE, panes: PANES }).foes.length).toBeGreaterThan(1)
      }
    }
    // The same night is a different night in another region.
    expect(JSON.stringify(tonight(7, 0, 'tide-dream'))).not.toBe(JSON.stringify(tonight(7, 0, 'well')))
  })
})

describe('the lantern, up or down', () => {
  it('is seen from much further when it\'s raised', () => {
    expect(sees(OPEN, thing(), you(15, 0, true))).toBe(true)
    expect(sees(OPEN, thing(), you(15, 0))).toBe(false)
    expect(sees(OPEN, thing(), you(18.2, 0))).toBe(true)
  })
  it('isn\'t seen from behind, or through a tram', () => {
    expect(sees(OPEN, thing(), you(23, 0, true))).toBe(false)
    const plan: StreetPlan = { ...OPEN, props: [{ kind: 'tram', at: [17, 0] }] }
    expect(hidden(plan, [22, 0], [12, 0])).toBe(true)
    expect(sees(plan, thing({ x: 21.5 }), you(16.8, 1.9, true))).toBe(false)
  })
})

describe('being chased', () => {
  it('gives you a moment, then runs, a little slower than you', () => {
    const near = you(17, 0, true), alert = run(OPEN, BEAT, thing(), near, 0.1)
    expect(alert.mood).toBe('alert')
    const chasing = run(OPEN, BEAT, alert, near, N.alert + 0.2)
    expect(chasing.mood).toBe('chase'); expect(chasing.x).toBeLessThan(20)
    expect(N.chase).toBeLessThan(N.speed)
  })
  it('gives up when you\'re far off, and goes back to its beat', () => {
    const lost = run(OPEN, BEAT, thing({ mood: 'chase' }), you(5, 0), 0.05)
    expect(lost.mood).toBe('lost')
    expect(run(OPEN, BEAT, lost, you(5, 0), 12).x).toBeGreaterThan(15)
  })
  it('catches you from behind if you\'re running from it, and meets you if you\'re not', () => {
    const chasing = thing({ mood: 'chase' })
    expect(touched(chasing, you(19.3, 0, false, -1, 0))).toBe('caught')
    expect(touched(chasing, you(19.3, 0, false, 1, 0))).toBe('met')
    expect(touched(thing(), you(20.5, 0, false, -1, 0))).toBe('met')
    expect(touched(chasing, you(17, 0))).toBeNull()
  })
  it('can be startled only while it hasn\'t seen you, and only from close by', () => {
    expect(canFlash(OPEN, thing(), you(22.5, 0))).toBe(true)
    expect(canFlash(OPEN, thing(), you(25, 0))).toBe(false)
    expect(canFlash(OPEN, thing({ mood: 'chase' }), you(22.5, 0))).toBe(false)
  })
})

it('can\'t be walked past: the end of a street is its lamp, in every region', () => {
  for (const id of REGION_IDS) {
    const { streets } = REGIONS[id]
    for (const plan of streets.slice(0, 3)) {
      for (let z = N.back; z <= N.front; z += 0.2) { const [x, at] = push(plan, plan.length, z); expect(atLamp(plan, x, at), `${plan.id} ${z}`).toBe(true) }
      expect(atLamp(plan, plan.lamp![0] - 4, 0)).toBe(false)
    }
    expect(atLamp(streets[3]!, 25, 0)).toBe(false)
  }
})

describe('things that aren\'t fights', () => {
  it('has one on every street', () => {
    expect(REGION.slice(0, 3).map(plan => plan.stop?.kind)).toEqual(['shy', 'tram', 'table'])
  })
  it('coaxes the shy one out by putting the lantern down and standing still', () => {
    const wait = (at: Walker, seconds: number, from = 0) => { for (let t = 0; t < seconds; t += 0.05) from = coax(from, [20, 0], at, 0.05); return from }
    expect(wait(you(18, 0), N.coax + 0.1)).toBe(1)
    expect(wait(you(18, 0, true), 5)).toBe(0); expect(wait(you(18, 0, false, 1, 0), 5)).toBe(0); expect(wait(you(12, 0), 5)).toBe(0)
    // A light in its face, and it's gone again.
    expect(wait(you(18, 0, true), 0.5, 0.9)).toBe(0)
  })
  it('moves the tram out of the way when its bell\'s rung, and turns every head', () => {
    const bend = REGION[1]!, gone = planNow(bend, ['tram'])
    expect(push(bend, 17, 0.4)).not.toEqual([17, 0.4]); expect(push(gone, 17, 0.4)).toEqual([17, 0.4]); expect(planNow(bend, ['shy'])).toBe(bend)
    const heard = hear(thing(), [28, 0]); expect(heard).toMatchObject({ mood: 'look', dx: 1 })
    expect(sees(OPEN, heard, you(17, 0, true))).toBe(false)
    expect(hear(thing({ mood: 'chase' }), [28, 0]).mood).toBe('chase'); expect(hear(thing(), [60, 0]).dx).toBe(-1)
  })
})
