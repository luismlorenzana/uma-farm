// All five on the screen: the light handed round, the lantern's glass, who stands in front of whom, talking to one of them, and a
// button that isn't there until it's useful.
import { afterEach, expect, it, vi } from 'vitest'
import { NO_LINES } from './lines'
import { Flat } from './stage/flat'
import { WORDS } from './words'
import { bond, table, type Who } from './testing'

let at: ReturnType<typeof table>
afterEach(() => at.clear())

it('passes the light with one tap, to a friend who asks for it, and explains it once', async () => {
  at = table('five', {}, { met: [] }); at.moment('bel', (fight) => { fight.foes.find((foe) => foe.id === 'hunter')!.element = 'thorn' }); await at.draw()
  expect(at.her('ada').disabled).toBe(true)
  await at.does('colour', 'small')
  expect(at.her('ada').dataset['helper']).toBe('true'); expect(at.says()).toBe('Tap me! I can take your extra turn.'); expect(at.state().met).toContain('pass')
  await at.click(at.her('ada'))
  expect(at.now().turn).toBe('ada'); expect(at.played).toContain('pass'); expect(at.stamps()).toContain('Chain +20%')
})

it('shines glass from the lantern, once a round, and asks for it when nobody has the colour', async () => {
  at = table('five'); at.moment('ada', (fight) => { for (const foe of fight.foes) foe.dazzled = foe.element !== 'steel' }); await at.draw()
  expect(at.has('[data-hint]')).toBe(true)
  await at.lantern('dream'); expect(at.now()).toMatchObject({ tint: 'dream', lantern: { used: true } }); expect(at.find('button.hw-lantern').disabled).toBe(true)
  // Her button is that colour now, whatever she is.
  expect(at.command('colour').getAttribute('aria-label')).toContain('Dream blade')
  await at.does('colour', 'big'); expect(at.now().offer).toBe(true)
  await at.click(at.find('[data-do=bloom]')); expect(at.played).toContain('bloom.full'); expect(at.now().moments).toContainEqual({ kind: 'full-bloom', by: 'ada' }); expect(at.state().blooms).toBe(1)
})

it('stands in front of a friend, or of the lantern', async () => {
  at = table('five'); at.moment('dot'); await at.draw()
  await at.click(at.command('part')); expect(at.has('[data-pick=friend]')).toBe(true); await at.click(at.her('eve')); expect(at.played).toContain('guard.up')
  await at.close(); at.moment('cass'); await at.draw(); await at.does('guard', 'lantern'); expect(at.played.filter((name) => name === 'guard.up')).toHaveLength(2)
})

it('brings somebody back, and does only one thing a round', async () => {
  at = table('five'); at.moment('ada', (fight) => { fight.heroes.find((one) => one.id === 'eve')!.health = 0 }); await at.draw()
  await at.lantern('rekindle-eve'); expect(at.now().heroes.find((one) => one.id === 'eve')!.health).toBeGreaterThan(0); expect(at.find('button.hw-lantern').disabled).toBe(true)
})

it('hits everybody at once with a Spell, without asking who, and gives a lift that shows', async () => {
  at = table('five'); at.moment('eve'); await at.draw()
  const before = at.now().foes.map((foe) => foe.health)
  await at.does('colour'); expect(at.now().foes.every((foe, i) => foe.health < before[i]!)).toBe(true)
  await at.close(); at.moment('eve'); await at.draw(); await at.does('second', 'ada'); expect(at.her('ada').querySelector('[aria-label=Veiled]')).not.toBeNull()
})

it('shows a button from the first time it’s useful, and not before', async () => {
  const buttons = () => at.all('.hw-commands button').map((one) => one.dataset['do'])
  at = table('five', { panes: [] }, { met: [] }); at.moment('ada'); await at.draw()
  expect(buttons()).toEqual(['colour', 'strike']); expect(at.find('button.hw-lantern').disabled).toBe(true)
  // The big one winds up: now there's something to stand in front of.
  await at.close(); at.moment('ada', (fight) => { fight.foes.find((foe) => foe.id === 'big')!.swinging = true }); await at.draw(); expect(buttons()).toEqual(['colour', 'strike', 'guard']); expect(at.state().met).toContain('guard')
  // It stays, and a fight after passing the light there's what each of them is for.
  await at.clear(); at = table('five', {}, { met: ['pass', 'guard'] }); at.moment('ada'); await at.draw(); expect(buttons()).toEqual(['colour', 'part', 'strike', 'guard']); expect(at.find('button.hw-lantern').disabled).toBe(false)
  // The big one, and her colour the other way, once your lantern's rank is high enough.
  await at.clear(); at = table('five', { rank: 10 }); at.moment('ada'); await at.draw(); expect(buttons()).toEqual(['colour', 'part', 'second', 'other', 'strike', 'guard'])
})

/** They're all down, and Ada's holding the light. */
const cornered = async (mood: 'shy' | 'cross', { friend = false, blooms = 3 } = {}) => {
  at = table('five', friend ? { bonds: [bond('ada', 1)] } : {}, { blooms, lines: { ...NO_LINES, asks: () => 'Somebody left me here.' } })
  at.moment('ada', (fight) => { Object.assign(fight, { offer: true, again: true, line: ['bel'] }); fight.light.now = 30; for (const foe of fight.foes) Object.assign(foe, { dazzled: true, mood }) }); await at.draw()
}
it('talks one of them round, and takes its glass home', async () => {
  await cornered('shy')
  await at.click(at.find('[data-do=ask]')); expect(at.has('[data-pick=foe]')).toBe(true)
  await at.click(at.find('.hw-whom button')); expect(at.has('[data-do=bloom]')).toBe(true)
  await at.click(at.find('[data-do=ask]')); await at.click(at.foe('big'))
  expect(at.find('.hw-deal').textContent).toContain('Somebody left me here.'); expect(at.has('.hw-nod')).toBe(false)
  await at.click(at.find('.hw-deal [data-do=kind]')); expect(at.find('.hw-thanks').textContent).toContain('All right, then')
  const { element } = at.now().foes.find((foe) => foe.id === 'big')!
  await at.click(at.find('.hw-deal [data-do=glass]')); expect(at.now().panes).toContain(element); expect(at.now().foes.find((foe) => foe.id === 'big')!.health).toBe(0); expect(at.has('.hw-deal')).toBe(false)
})
it('calls a region\'s lost thing by its kind, says what it does, and talks in its kind\'s own words (docs/foes.md, "The kinds")', async () => {
  const lines = { ...NO_LINES, named: (kind: string) => `The ${kind}s`, asks: (_mood: string, _thing: string, kind?: string) => `Spoken by a ${kind}.` }
  at = table('chain', { region: 'tide-dream', seed: 2 }, { blooms: 3, lines: lines as typeof NO_LINES })
  at.moment('ada', (fight) => { Object.assign(fight, { offer: true, again: true, line: ['bel'] }); for (const foe of fight.foes) foe.dazzled = true }); await at.draw()
  const foe = at.now().foes[0]!, tag = at.find(`.hw-tag [data-foe="${foe.id}"]`)
  expect(foe.kind).toBeTruthy(); expect(tag.getAttribute('aria-label')).toContain(`The ${foe.kind}s`); expect(tag.dataset['about']).toContain(WORDS.habits[foe.kind!])
  await at.click(at.find('[data-do=ask]')); await at.click(at.foe(foe.id))
  expect(at.find('.hw-deal').textContent).toContain(`Spoken by a ${foe.kind}.`)
})
it('shows a foe\'s own published picture where there is one, and the stage\'s paper drawing where there isn\'t (docs/foes.md, "Their pictures")', async () => {
  const unseen = vi.spyOn(Flat.prototype, 'unseen')
  at = table('five', {}, {
    art: (slot) => ({ url: `x/${slot.subject}`, source: 'stand-in', width: 1, height: 1, key: `foe/${slot.subject}/-/-`, ...(slot.subject === 'hollowborn-umbrella' && { signed: true }) }),
    picture: (slot) => <img data-picture={slot.subject} alt="" />,
  })
  at.moment('ada'); await at.draw()
  expect(at.find('.hw-foe-art[data-at="small"] img').dataset['picture']).toBe('hollowborn-umbrella')
  expect(at.has('.hw-foe-art[data-at="big"]')).toBe(false)
  expect(at.find('.hw-tag[data-at="small"]').dataset['art']).toBe('published'); expect(at.find('.hw-tag[data-at="big"]').dataset['art']).toBe('stand-in')
  expect([...unseen.mock.calls.at(-1)![0]]).toEqual(['small'])
})
it('startles them if you say the wrong thing, and shows you what it was like', async () => {
  await cornered('cross'); await at.click(at.find('[data-do=ask]')); await at.click(at.foe('small')); await at.click(at.find('.hw-deal [data-do=kind]'))
  expect(at.stamps()).toContain('Cross'); expect(at.now().foes.every((foe) => foe.health > 0 && !foe.dazzled)).toBe(true)
})
it('has a friend nod at the answer she’d try, and nobody to talk to before the third Full Bloom', async () => {
  await cornered('cross', { friend: true }); await at.click(at.find('[data-do=ask]')); await at.click(at.foe('hunter'))
  expect(at.find('.hw-nod').textContent).toBe('Ada nods'); expect(at.find('.hw-know').dataset['do']).toBe('plain')
  await at.clear(); at = table('five', {}, { met: ['pass'], blooms: 2 }); at.moment('ada' satisfies Who, (fight) => { Object.assign(fight, { offer: true, again: true }); for (const foe of fight.foes) foe.dazzled = true }); await at.draw()
  expect(at.has('[data-do=bloom]')).toBe(true); expect(at.has('[data-do=ask]')).toBe(false); expect(at.says()).toBe('They’re all down. Together?')
})

it('marks nothing for you in her first fight, and nothing covers it as a pop-up (HR32)', async () => {
  at = table('first', {}, { met: [] }); at.moment('ada'); await at.draw()
  expect(at.has('[data-hint]')).toBe(false); expect(at.has('[data-helper]')).toBe(false)
  expect(at.has('[role=dialog]')).toBe(false); expect(at.has('[aria-modal]')).toBe(false)
  expect(at.all('button').every((one) => one.closest('.hw-fight'))).toBe(true)
})
