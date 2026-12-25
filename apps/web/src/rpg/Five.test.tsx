import { afterEach, beforeEach, expect, it } from 'vitest'
import { id, table } from './testing'

let at: ReturnType<typeof table>
beforeEach(() => { at = table('five') })
afterEach(() => at.clear())

it('passes the light with one tap, to a friend who asks for it', async () => {
  at.moment('bryony'); await at.draw()
  expect(at.named('Tansy').disabled).toBe(true)
  await at.click(at.named('Thunderhead')); await at.click(at.named('Lost umbrella'))
  expect(at.box.querySelector('[data-helper]')!.getAttribute('aria-label')).toContain('Tansy')
  expect(at.box.textContent).toContain('Give it to me')
  await at.click(at.named('Tansy'))
  expect(at.now().turn).toBe(id('tansy'))
  expect(at.played).toContain('pass')
})

it('shines glass from the lantern, once a round, and asks for it when nobody has the colour', async () => {
  at.moment('tansy', fight => { for (const foe of fight.foes) foe.dazzled = foe.element !== 'steel' }); await at.draw()
  expect(at.box.querySelector('[data-hint]')).not.toBeNull()
  await at.click(at.named('Your lantern')); await at.click(at.named('Dream'))
  expect(at.now()).toMatchObject({ tint: 'dream', lantern: { used: true } })
  await at.click(at.named('Crosswind')); await at.click(at.named('Lost suitcase'))
  expect(at.now().offer).toBe(true)
  await at.click(at.named('Full Bloom'))
  expect(at.played).toContain('bloom.full')
  expect(at.now().moments).toContainEqual({ kind: 'full-bloom', by: id('tansy') })
})

it('stands in front of a friend or of the lantern', async () => {
  at.moment('linnet'); await at.draw()
  await at.click(at.named('Behind me')); expect(at.box.querySelector('[data-pick=friend]')).not.toBeNull()
  await at.click(at.named('Marlow'))
  expect(at.played).toContain('guard.up')
  at.moment('sorrel'); await at.close(); await at.draw()
  await at.click(at.named('Guard')); await at.click(at.named('Your lantern'))
  expect(at.played.filter(name => name === 'guard.up')).toHaveLength(2)
})

it('brings somebody back, and says why it can\'t do two things', async () => {
  at.moment('tansy', fight => { fight.heroes.find(one => one.id === id('marlow'))!.health = 0 }); await at.draw()
  await at.click(at.named('Your lantern')); await at.click(at.named('Bring Marlow back'))
  expect(at.now().heroes.find(one => one.id === id('marlow'))!.health).toBeGreaterThan(0)
  await at.click(at.named('Your lantern'))
  expect(at.named('Draw it in').disabled).toBe(true)
})

it('hits everybody at once with a staff, without asking who', async () => {
  at.moment('marlow'); await at.draw()
  const before = at.now().foes.map(foe => foe.health)
  await at.click(at.named('Cold snap'))
  expect(at.now().foes.every((foe, i) => foe.health < before[i]!)).toBe(true)
})

/** They're all down, and Tansy's holding the light. */
const cornered = async (mood: 'shy' | 'cross', friend = false) => {
  if (friend) { await at.clear(); at = table('five', { bonds: [{ heroine: id('tansy'), tier: 'friend', bar: 10, perks: { friend: true, trusted: false, dating: false, trueLove: false } }] }) }
  at.moment('tansy', fight => { Object.assign(fight, { offer: true, again: true, line: [id('bryony')] }); fight.light.now = 30; for (const foe of fight.foes) Object.assign(foe, { dazzled: true, mood }) })
}
it('talks one of them round, and takes its glass home', async () => {
  await cornered('shy'); await at.draw()
  await at.click(at.named('Talk to one')); expect(at.box.querySelector('[data-pick=foe]')).not.toBeNull()
  await at.click(at.named('Never mind')); expect(at.named('Full Bloom')).toBeTruthy()
  await at.click(at.named('Talk to one')); await at.click(at.named('Lost suitcase'))
  expect(at.box.querySelector('.hw-deal')!.textContent).toContain('It\'s only socks'); expect(at.box.querySelector('.hw-nod')).toBeNull()
  await at.click(at.named('Take your time')); expect(at.box.querySelector('.hw-thanks')!.textContent).toContain('All right, then')
  await at.click(at.named('Its pane of Steel'))
  expect(at.now().panes).toContain('steel'); expect(at.now().foes.find(foe => foe.id === 'big')!.health).toBe(0); expect(at.box.querySelector('.hw-deal')).toBeNull()
})
it('startles them if you say the wrong thing, and shows you what it was like', async () => {
  await cornered('cross'); await at.draw()
  await at.click(at.named('Talk to one')); await at.click(at.named('Lost umbrella')); await at.click(at.named('You poor thing'))
  expect([...at.box.querySelectorAll('.hw-pop')].map(one => one.textContent)).toContain('Cross')
  expect(at.now().foes.every(foe => foe.health > 0 && !foe.dazzled)).toBe(true)
})
it('has a friend nod at the answer she\'d try', async () => {
  await cornered('cross', true); await at.draw()
  await at.click(at.named('Talk to one')); await at.click(at.named('Lost clock'))
  expect(at.box.querySelector('.hw-nod')!.textContent).toBe('Tansy nods'); expect(at.box.querySelector('.hw-know')!.textContent).toContain('I\'ll write it down')
})
