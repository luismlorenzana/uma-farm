import { describe, expect, it } from 'vitest'
import { canAsk, hasGlass, prepare, standing, step, whisper, whyNot, type Fight, type HeroSpec, type Order } from './battle'
import { MOODS, type Answer, type Element, type Habit, type Mood, type Part, type Style } from './elements'
import { NUMBERS as N } from './numbers'

const hero = (id: string, element: Element, style: Style, part: Part, habit: Habit): HeroSpec => ({ id, element, style, part, habit, breath: N.hero.breath, ...N.parts[part] })
const FIVE = [hero('gale', 'gale', 'blade', 'star', 'held'), hero('storm', 'storm', 'shot', 'trickster', 'weak'), hero('flame', 'flame', 'spell', 'muse', 'lift'), hero('sun', 'radiance', 'blade', 'shield', 'cover'), hero('frost', 'frost', 'spell', 'healer', 'heal')]
const order = (more: Partial<Order> = {}): Order => ({ party: FIVE.map(one => one.id), bonds: [], encounter: 'five', seed: 1, heroes: FIVE, panes: ['dream', 'tide', 'thorn'], ...more })
/** Everybody's down, and Gale is holding the light. */
const cornered = (more: Partial<Order> = {}, mood: Mood = 'shy'): Fight => {
  const fight = structuredClone(prepare(order(more))) as Fight
  Object.assign(fight, { turn: 'gale', marked: 'gale', chain: { count: 0, held: ['gale'] }, again: true, offer: true, line: ['storm'], events: [] }); fight.light.now = 40
  for (const foe of fight.foes) Object.assign(foe, { health: foe.most, dazzled: true, wary: false, swinging: false, mood })
  for (const one of fight.heroes) Object.assign(one, { health: one.most.health, dazzled: false })
  return fight
}
const wrong = (mood: Mood) => (['kind', 'cheeky', 'plain'] as Answer[]).find(how => how !== MOODS[mood])!
const is = (fight: Fight) => fight.events.map(event => event.is)

describe('asking', () => {
  it('is a third choice when they\'re all down, once a fight', () => {
    const asked = step(cornered(), { do: 'ask', at: 'big' })
    expect(asked).toMatchObject({ offer: false, turn: 'gale', asking: { foe: 'big', step: 'talk' } }); expect(is(asked)).toEqual(['asked'])
    expect(whyNot(asked, { do: 'strike', at: 'small' })).toContain('waiting for an answer'); expect(whyNot(asked, { do: 'thanks', pick: 'light' })).toContain('thanking')
    expect(canAsk({ ...cornered(), asked: true })).toBe(false); expect(whyNot({ ...cornered(), asked: true }, { do: 'ask', at: 'big' })).toContain('had your talk')
    expect(whyNot({ ...cornered(), offer: false }, { do: 'ask', at: 'big' })).toContain('all down')
  })
  it('sends her home happy if you answer her well, and the others get up', () => {
    for (const mood of Object.keys(MOODS) as Mood[]) {
      const said = step(step(cornered({}, mood), { do: 'ask', at: 'big' }), { do: 'answer', how: MOODS[mood] })
      expect(said.asking).toEqual({ foe: 'big', step: 'thanks' }); expect(said.events).toContainEqual({ is: 'spoke', who: 'big', how: MOODS[mood], well: true, mood })
      const light = step(said, { do: 'thanks', pick: 'light' })
      expect(light.light.now).toBe(40 + N.ask.light); expect(light.asking).toBeNull(); expect(light.foes.find(foe => foe.id === 'big')!.health).toBe(0)
      expect(standing(light.foes).map(foe => [foe.dazzled, foe.wary])).toEqual([[false, true], [false, true]])
      expect(light.turn).toBe('storm')
    }
  })
  it('leaves you her glass if you\'d rather, unless you have it', () => {
    const talk = (id: string, panes: Element[] = ['dream', 'tide', 'thorn']) => { const fight = cornered({ panes }); return step(step(fight, { do: 'ask', at: id }), { do: 'answer', how: MOODS.shy }) }
    expect(step(talk('big'), { do: 'thanks', pick: 'glass' }).panes).toEqual(['dream', 'tide', 'thorn', 'steel'])
    expect(hasGlass(talk('small'))).toBe(false); expect(whyNot(talk('small'), { do: 'thanks', pick: 'glass' })).toContain('already')
    expect(hasGlass(talk('big', ['dream', 'tide', 'thorn', 'flame', 'frost', 'gale']))).toBe(false)
  })
  it('startles them all if you don\'t, and they all act at once', () => {
    const fight = step(step(cornered({}, 'cross'), { do: 'ask', at: 'big' }), { do: 'answer', how: wrong('cross') })
    expect(fight.asking).toBeNull(); expect(is(fight).filter(event => event === 'rise')).toHaveLength(3)
    // The big one swings back; the other two hit.
    expect(is(fight)).toEqual(expect.arrayContaining(['swing', 'nip'])); expect(standing(fight.foes)).toHaveLength(3); expect(fight.turn).toBe('storm')
  })
  it('ends once, and not twice, if the startle puts your lantern out', () => {
    const start = cornered({}, 'cross'); start.light.now = 1; for (const foe of start.foes) foe.aim = 'lantern'
    const fight = step(step(start, { do: 'ask', at: 'small' }), { do: 'answer', how: wrong('cross') })
    expect(fight.over).toBe('lost'); expect(is(fight).filter(event => event === 'lost')).toHaveLength(1)
  })
  it('wins the fight if she was the last of them', () => {
    const last = cornered(); for (const foe of last.foes) if (foe.id !== 'big') foe.health = 0
    expect(step(step(step(last, { do: 'ask', at: 'big' }), { do: 'answer', how: 'kind' }), { do: 'thanks', pick: 'light' }).over).toBe('won')
  })
  it('gets a whisper from a friend, and Life hears she was right', () => {
    const friend = { bonds: [{ heroine: 'gale', tier: 'friend' as const, bar: 10, perks: { friend: true, trusted: false, dating: false, trueLove: false } }] }
    const asked = step(cornered(friend, 'proud'), { do: 'ask', at: 'big' })
    expect(whisper(asked)).toBe('cheeky'); expect(whisper(step(cornered({}, 'proud'), { do: 'ask', at: 'big' }))).toBeNull()
    expect(step(asked, { do: 'answer', how: 'cheeky' }).moments).toContainEqual({ kind: 'talked-down', by: 'gale', foe: 'suitcase' })
  })
  it('isn\'t for her opening, or a coven woman', () => {
    expect(canAsk(prepare(order({ encounter: 'first', heroes: [FIVE[0]!] })))).toBe(false); expect(canAsk(prepare(order({ encounter: 'masks' })))).toBe(false)
  })
  it('gives them all kinds of moods, and the same ones every time you replay it', () => {
    const moods = Array.from({ length: 60 }, (_, seed) => prepare(order({ seed })).foes.map(foe => foe.mood))
    for (const mood of Object.keys(MOODS)) expect(moods.flat().filter(one => one === mood).length).toBeGreaterThan(20)
    expect(prepare(order({ seed: 9 })).foes.map(foe => foe.mood)).toEqual(moods[9])
  })
})
