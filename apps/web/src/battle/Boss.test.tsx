// A coven woman on the screen: her offer, her masks, her rule at work, and what she hides, which the screen has to keep.
import { afterEach, expect, it } from 'vitest'
import { bond, lead, table } from './testing'

let at: ReturnType<typeof table>
afterEach(() => at.clear())
const her = (coven: Parameters<typeof lead>[0], rank?: Parameters<typeof lead>[1], more: Parameters<typeof table>[1] = {}, state: Parameters<typeof table>[2] = {}) => table('chapter/objective', { leads: [lead(coven, rank)], ...more }, state)
const labels = () => at.all('.hw-tag button').map((one) => one.getAttribute('aria-label'))

it('hears her out, and turns her down', async () => {
  at = her('storm'); at.moment('ada', (fight) => { Object.assign(fight, { deal: 1, dealer: 'lead' }) }); await at.draw()
  expect(at.find('.hw-deal').textContent).toContain('Marrable'); expect(at.all('.hw-deal button')).toHaveLength(2)
  await at.click(at.find('[data-do=refuse]')); expect(at.now().deal).toBeNull(); expect(at.has('.hw-deal')).toBe(false)
})
it('says what you noticed by day, only when you did', async () => {
  at = her('storm', 'lieutenant', { noticed: true }); at.moment('ada', (fight) => { Object.assign(fight, { deal: 1, dealer: 'lead', round: 2 }) }); await at.draw()
  const before = at.now().foes[0]!.health
  await at.click(at.find('[data-do=know]')); expect(at.now().foes[0]!.health).toBeLessThan(before)
  // She answers on screen, since nothing's said out loud.
  expect(at.says()).toBe('Who told you about that?')
})
it('blooms with you once her ring’s full, and then the ring’s empty', async () => {
  at = her('storm', 'lieutenant', { bonds: [bond('ada', 4)] }); at.moment('ada'); await at.draw(); expect(at.has('[data-do=duo]')).toBe(false)
  await at.close(); at.moment('ada', (fight) => { fight.heroes[0]!.ring = 100 }); await at.draw()
  await at.does('duo', 'lead'); expect(at.now().moments).toContainEqual({ kind: 'duo-bloom', by: 'ada' }); expect(at.now().heroes[0]!.did.duo).toBe(true); expect(at.has('[data-do=duo]')).toBe(false)
})
it('offers the mask you’d reached after a loss, or the start', async () => {
  at = her('storm'); at.moment('ada', (fight) => { fight.over = 'lost'; fight.foes[0]!.mask = 1 }); await at.draw()
  expect(at.all('.hw-card button').map((one) => one.dataset['do'])).toEqual(['mask', 'again', 'later'])
  await at.click(at.find('[data-do=again]')); expect(at.now()).toMatchObject({ over: null, round: 1 }); expect(at.has('.hw-card')).toBe(false)
})
it('says whose rule it was when a flourish does something', async () => {
  at = table('five'); at.moment('ada', (fight) => { fight.foes[0]!.health = 1; fight.line = ['cass'] }); await at.draw()
  await at.does('strike', 'small'); expect(at.now()).toMatchObject({ again: true, turn: 'ada' }); expect(at.stamps()).toContain('And another')
})

it('marks whoever Storm’s lightning is coming for, and nobody when it isn’t', async () => {
  at = her('storm'); at.moment('dot', (fight) => { fight.foes[0]!.bolt = true; fight.marked = 'cass' }); await at.draw()
  expect(at.all('.hw-marked')).toHaveLength(1); expect(at.her('cass').querySelector('.hw-marked')).not.toBeNull()
  await at.close(); at.moment('dot', (fight) => { fight.foes[0]!.bolt = false }); await at.draw(); expect(at.all('.hw-marked')).toHaveLength(0)
})
it('hides what Shade hides, until the lantern shows it', async () => {
  at = her('shade', 'herald'); at.moment('ada', (fight) => { fight.foes[0]!.mask = 1 }); await at.draw()
  expect(labels()[0]).toContain('You can’t see who'); expect(labels()[0]).not.toMatch(/Looking at/); expect(at.all('.hw-line li')).toHaveLength(5); expect(at.all('.hw-line .hw-sr')).toHaveLength(1)
  await at.lantern('draw'); expect(labels()[0]).toContain('Looking at'); expect(at.all('.hw-line .hw-sr').length).toBeGreaterThan(5)
  // Behind her own face, not even how she's doing.
  await at.close(); at.moment('ada', (fight) => { fight.foes[0]!.mask = 2; fight.lantern.used = false }); await at.draw(); expect(labels()[0]).not.toMatch(/\d+ of \d+/); expect(at.has('.hw-tag meter')).toBe(false)
})
it('gives nothing away about which Dream is real, until the lantern does', async () => {
  at = her('dream', 'herald'); await at.draw(); at.moment('ada', (fight) => { fight.lantern.used = false }); await at.close(); await at.draw()
  expect(labels().length).toBeGreaterThan(1); expect(new Set(labels()).size).toBe(1); expect(at.has('.hw-name')).toBe(false)
  await at.lantern('draw'); expect(new Set(labels()).size).toBeGreaterThan(1); expect(at.all('.hw-tag[data-not]')).toHaveLength(labels().length - 1)
  // Hitting one that isn't her says so.
  const not = at.now().foes.find((foe) => foe.plan === 'double')!; await at.does('strike', not.id); expect(at.stamps()).toContain('That wasn’t her')
})
it('locks what Steel has bought, and buys it back', async () => {
  at = her('steel'); at.moment('ada', (fight) => { fight.locked = ['ada'] }); await at.draw()
  expect(at.command('colour').textContent).toContain('Bought'); await at.click(at.command('colour')); expect(at.says()).toContain('been bought'); expect(at.has('[data-pick]')).toBe(false)
  await at.lantern('buy-ada'); expect(at.now().locked).toEqual([]); expect(at.command('colour').textContent).not.toContain('Bought')
})
it('puts Thorn’s roots where they can be weeded, and marks who Radiance and Frost have', async () => {
  at = her('thorn', 'herald'); at.moment('ada', (fight) => { const [lead] = fight.foes; fight.foes = [lead!, { ...lead!, id: 'lead~root-1', plan: 'root', element: 'thorn', masks: undefined, health: 16, most: 16 } as never] }); await at.draw()
  expect(at.foe('lead~root-1').getAttribute('aria-label')).toMatch(/^Root, Thorn, 16 of 16/); await at.does('strike', 'lead~root-1'); expect(at.now().foes.find((foe) => foe.id === 'lead~root-1')?.health ?? 0).toBeLessThan(16)
  await at.clear(); at = her('radiance'); at.moment('ada', (fight) => { fight.spot = 'dot'; fight.heroes.find((one) => one.id === 'eve')!.frozen = true }); await at.draw()
  expect(at.her('dot').dataset['lit']).toBe('true'); expect(at.her('eve').getAttribute('aria-label')).toContain('Frozen')
})
