// Plays a fight through the buttons on its screen, for the checks, the tests and the phone playthrough. What to do comes from the
// simulated players in packages/rules/sim, who read the fight out of the save. Every move they make has to have a button.
import { fileURLToPath } from 'node:url'
import type { Fight, Move } from '@farm/rules/battle'
import type * as Players from '../../../packages/rules/sim/players'

/** As much of a page as this needs: uma-kit's checks give it, and so does a test. */
export interface Page {
  has(selector: string): Promise<boolean>
  press(selector: string): Promise<boolean>
  /** A thumb, where there's one: it presses whatever's on top. */
  touch?(selector: string): Promise<void>
  until(...selectors: string[]): Promise<string>
  eval<T>(script: string): Promise<T>
}
type Known = Pick<typeof Players, 'careful' | 'colours' | 'strikes'>
export type Moment = 'her first Bloom' | 'her turn' | 'they’re all down' | 'somebody’s talking' | 'won' | 'lost'

/** The simulated players, straight from their source. */
export async function loadPlayers(): Promise<Known> {
  const { createServer } = await import('vite'), rules = fileURLToPath(new URL('../../../packages/rules', import.meta.url))
  const server = await createServer({ root: rules, configFile: false, logLevel: 'error', server: { middlewareMode: true }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } })
  try { return await server.ssrLoadModule(`${rules}/sim/players.ts`) as Known } finally { await server.close() }
}

/** The fight as the save has it: a move is written down before the picture shows it. */
export const readFight = (page: Page): Promise<Fight | null> => page.eval(`new Promise((ok, no) => {
  const open = indexedDB.open('uma-farm-v1')
  open.onerror = () => no(open.error)
  open.onsuccess = () => { const all = open.result.transaction('saves').objectStore('saves').getAll(); all.onerror = () => no(all.error); all.onsuccess = () => { open.result.close(); ok(all.result.map((row) => row.save ?? row).sort((a, b) => b.savedAt - a.savedAt)[0]?.state.rpg.fight?.now ?? null) } }
})`)
/** What the screen's waiting for: a choice of hers, an answer of yours, or the end. */
const WAITING = '.hw-fight:not([data-busy])'
export const waitForTurn = (page: Page): Promise<string> => page.until(`${WAITING}[data-over='won'] .hw-card`, `${WAITING}[data-over='lost'] .hw-card`, `${WAITING} .hw-offer button`, `${WAITING} .hw-deal button`, `${WAITING}[data-turn]:not([data-offer])`)

/** Presses the buttons for one move. False when one of them isn't there. */
export async function press(page: Page, move: Move): Promise<boolean> {
  const tap = async (selector: string) => { const at = `${selector}:not(:disabled)`; if (!await page.has(at)) return false; if (page.touch) await page.touch(at); else await page.press(at); return true }
  switch (move.do) {
    case 'bloom': case 'hold': case 'take': case 'refuse': case 'know': return tap(`[data-do='${move.do}']`)
    case 'answer': return tap(`.hw-deal [data-do='${move.how}']`)
    case 'thanks': return tap(`.hw-deal [data-do='${move.pick}']`)
    case 'pass': return tap(`.hw-party [data-hero='${move.at}']`)
    case 'shine': return await tap('button.hw-lantern') && await tap(`[data-act='${move.pane}']`)
    case 'draw': return await tap('button.hw-lantern') && await tap(`[data-act='draw']`)
    case 'rekindle': case 'buy': return await tap('button.hw-lantern') && await tap(`[data-act='${move.do}-${move.at}']`)
    case 'ask': return await tap(`[data-do='ask']`) && (await page.has('.hw-deal') || await tap(`.hw-tag [data-foe='${move.at}']`))
  }
  if (!await tap(`.hw-commands [data-do='${move.do}']`)) return false
  // Some need nobody chosen.
  const pick = await page.eval<string | null>(`document.querySelector('.hw-fight')?.dataset.pick ?? null`)
  return pick === null || tap(pick === 'foe' ? `.hw-tag [data-foe='${move.at}']` : move.at === 'lantern' ? 'button.hw-lantern' : `.hw-party [data-hero='${move.at}']`)
}

/** Keep the opening line on the first try, then vary how the player spends her turns. */
function approach(careful: Known['careful'], tries: number) {
  const ways = [careful({ parts: true }), careful({ parts: false }), careful({ glass: false, parts: true })]
  return ways[tries % ways.length]!
}

/** A lamp can leave very little light. Try faster attacks, then cover the lantern when a foe targets it.
 * On the last two tries, go back on the attack after the first three rounds. */
export function nightApproach({ careful, colours }: Known, tries: number): Players.Player {
  const attack = careful({ parts: true }), steady = careful(), quick = colours({ glass: true })
  const plan = tries % 6
  if (plan === 0) return attack
  if (plan === 1) return steady
  if (plan === 2) return quick
  return fight => {
    if (plan >= 4 && fight.round > 3) return plan === 4 ? quick(fight) : attack(fight)
    const move = steady(fight)
    const threatened = fight.foes.some(foe => foe.health > 0 && !foe.dazzled && foe.aim === 'lantern')
    const covered = fight.heroes.some(hero => hero.guards.includes('lantern'))
    if (threatened && !covered && (move.do === 'strike' || move.do === 'colour' || move.do === 'part')) return { do: 'guard', at: 'lantern' }
    return move
  }
}

/** A fight to its end, `well` or `badly`. `seen` is called at each choice, before it's made, to look at the screen. The same moves
 * would end the same way, so each of the `tries` is played a little differently. */
export async function playFight(page: Page, how: 'well' | 'badly', { careful, colours, strikes }: Known, { seen = async () => {}, most = 160, tries = 0, player }: { seen?: (what: Moment, fight?: Fight) => Promise<void>; most?: number; tries?: number; player?: Players.Player } = {}): Promise<'won' | 'lost'> {
  const first = how === 'badly' ? strikes : player ?? approach(careful, tries)
  if (await page.until('.hw-bloom', '.hw-fight') === '.hw-bloom') { await seen('her first Bloom'); if (page.touch) await page.touch('.hw-bloom'); else await page.press('.hw-bloom') }
  for (let n = 0; n < most; n++) {
    const at = await waitForTurn(page), fight = (await readFight(page))!
    if (at.includes('.hw-card')) { await seen(fight.over!); return fight.over! }
    await seen(at.includes('.hw-offer') ? 'they’re all down' : at.includes('.hw-deal') ? 'somebody’s talking' : 'her turn', fight)
    // A button she hasn't met yet isn't there, so then it's played with the ones that are.
    const moves = how === 'badly' ? [strikes(fight)] : [first(fight), colours({ glass: true })(fight), colours()(fight), strikes(fight)]
    let done = false
    for (const move of moves) if (await press(page, move)) { done = true; break }
    if (!done) throw new Error(`Nothing on the screen does ${moves.map((move) => move.do).join(', ')}`)
    // A tap while they move hurries them along.
    await page.eval(`document.querySelector('.hw-fight[data-busy]')?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))`)
  }
  throw new Error('The fight never ended')
}

/** After a defeat the lamp restores the same encounter. Pass the attempt to the player so it can change tactics. */
export async function winOnPaper<P extends Required<Pick<Page, 'until' | 'has' | 'touch'>>>(
  page: P, selector: string, fight: (page: P, tries: number) => Promise<'won' | 'lost'>, limit: number, failure: string,
): Promise<void> {
  for (let tries = 0; tries < limit; tries++) {
    await page.until(selector)
    await page.touch(selector)
    if (await fight(page, tries) === 'won') return
    await page.until('.nw-list')
    if (await page.has('[data-paper=lamp]') && !await page.has(selector)) {
      await page.touch('[data-paper=lamp]')
      await page.touch('[data-do=onward]')
    }
  }
  throw new Error(failure)
}
