// What's said about one event as it lands: the word or the number stamped on it, a sound, and whoever speaks up. Everything here
// reads with the sound off.
import * as rpg from '@farm/rules/battle'
import type { Lines, When } from './lines'
import type { HollowSound, SoundName } from './sound'
import { ruleOf } from './teach'
import { GLASS } from './theme'
import { WORDS, type Idea } from './words'

const W = WORDS.fight
export type Stamp = 'plain' | 'weak' | 'loss' | 'word' | 'good'
export interface Teller {
  lines: Lines
  sound: HollowSound
  /** Stamps something on somebody, or on the `lantern`. */
  pop(at: string, text: string, kind: Stamp): void
  /** Explains an idea, if nobody has yet. True when she did. */
  teach(idea: Idea, by: string, own?: string): boolean
  /** One line, over whoever says it. A foe by her id too. */
  speak(who: string, text: string | undefined): void
}
/** What one fight has said so far, so nothing's said to death. */
export interface Said { chain: number; saver: string | null; hers: Set<string>; talked: Set<string> }
export const nothingSaid = (): Said => ({ chain: 0, saver: null, hers: new Set(), talked: new Set() })

export function tell(event: rpg.FightEvent, seen: rpg.Fight, said: Said, { lines, sound, pop, teach, speak }: Teller): void {
  const hear = (name: SoundName) => sound.play(name), many = seen.heroes.length > 1, holder = seen.turn ?? seen.heroes[0]!.id, W2 = WORDS.coven
  /** One of hers from the pack, once a fight for each moment. */
  const hers = (id: string, when: When) => { const key = `${when}:${id}`; if (!many || said.hers.has(key)) return; said.hers.add(key); speak(id, lines.hers(id, when)) }
  // The first time a coven's rule does something, somebody says what it is.
  const rule = ruleOf(event), whose = 'on' in event ? event.on : 'who' in event && typeof event.who === 'string' ? event.who : holder
  if (rule) teach(rule as Idea, seen.heroes.some((one) => one.id === whose) ? whose : holder)
  switch (event.is) {
    case 'turn': {
      said.chain = 0; if (many) sound.music(seen.foes.some((foe) => foe.masks) ? 'boss' : 'fight', 2); hear('turn.hers')
      const boss = seen.foes.find((foe) => foe.masks)
      if (seen.round === 1 && boss && !said.talked.has(boss.id)) { said.talked.add(boss.id); if (!teach('masks', event.who)) speak(boss.id, lines.rival(boss.slot, 'talk')) }
      else if (seen.round === 1) teach(many ? 'five' : 'first', event.who)
      if (seen.light.now <= seen.light.most * 0.4) teach('low', event.who)
      break
    }
    case 'hit': {
      const how = seen.heroes.find((one) => one.id === event.by)?.style ?? 'blade'
      if (event.element && event.how !== 'follow') hear(`cast.${event.element}`)
      hear(event.weak ? 'hit.weak' : event.element && event.element === seen.foes.find((foe) => foe.id === event.at)?.element ? 'hit.dull' : `hit.${how}`)
      pop(event.at, String(event.amount), event.weak ? 'weak' : 'plain')
      if (event.weak && seen.foes.find((foe) => foe.id === event.at)?.wary && !teach('wary', event.by)) hear('foe.shut')
      if (event.how === 'part' || event.how === 'other') hers(event.by, 'strike')
      break
    }
    case 'opened': hear('opening'); pop(event.who, W.opened, 'word'); break
    case 'trouble': hear('trouble'); pop(event.who, WORDS.trouble[event.trouble][0], 'word'); break
    case 'dazzled':
      said.chain++; hear(`dazzle.${Math.min(5, said.chain) as 1 | 2 | 3 | 4 | 5}`); if (many) sound.music(seen.foes.some((foe) => foe.masks) ? 'boss' : 'fight', Math.min(4, 2 + said.chain))
      pop(event.who, W.dazzled, 'word'); if (event.stopped) pop('lantern', W.stopped, 'word')
      break
    case 'full-colour': hear('colour.go'); pop(event.who, W.inColour, 'word'); break
    case 'duo': hear('bloom.duo'); break
    case 'saved': said.saver = event.by; pop(event.by, W.saved, 'word'); break
    case 'answered': {
      const her = seen.foes.find((foe) => foe.masks), dealer = her?.id
      hear(event.how === 'refuse' ? 'offer.refused' : 'offer.taken')
      // Say what she lost, and she says it herself.
      if (dealer) speak(dealer, lines.rival(her?.slot, event.how === 'know' ? 'lost' : `answer/${event.how}`) ?? WORDS.answers[event.how])
      if (event.how === 'know' && dealer) pop(dealer, W.dazzled, 'word')
      if (event.how === 'take') for (const id of event.mask === 1 ? ['lantern'] : rpg.standing(seen.heroes).map((one) => one.id)) pop(id, '+', 'good')
      break
    }
    case 'flourish': pop(event.who, WORDS.flourish[event.which][0], 'word'); break
    case 'keepsake': pop(event.who, WORDS.keepsake[event.which], 'word'); break
    case 'warm': hear('heal'); for (const one of rpg.standing(seen.heroes)) pop(one.id, '+', 'good'); break
    case 'state': hear(rpg.isLift(event.state) ? 'lift' : 'drop'); if (event.turns) pop(event.at, WORDS.state[event.state][0], 'word'); break
    case 'spoke': pop(event.who, W.moods[event.mood], event.well ? 'word' : 'loss'); if (!event.well) speak(event.who, lines.takes(event.mood, false, seen.foes.find((one) => one.id === event.who)?.kind)); break
    case 'thanks': if (event.pick === 'light') pop('lantern', `+${rpg.NUMBERS.ask.light}`, 'good'); break
    case 'mask': {
      hear('mask.crack'); pop(event.who, String(event.amount), 'weak')
      // A Lieutenant's first crack leaves her coven's name, the word after the deed (HR32).
      const she = seen.foes.find((foe) => foe.id === event.who), coven = she?.masks?.[0]?.rule
      if (event.mask === 1 && she?.masks?.length === 2 && coven && !said.talked.has(`crack:${she.id}`)) { said.talked.add(`crack:${she.id}`); pop(event.who, GLASS[coven].name, 'word') }
      break
    }
    case 'offered': hear('offer'); break
    case 'again':
      hear('kindle')
      if (!many) {
        pop(event.who, W.kindle, 'word')
        teach('again', event.who, lines.first(event.who, 'first-again'))
      }
      break
    case 'pass': hear('pass'); pop(event.to, `${W.chain} +${Math.round(event.count * rpg.NUMBERS.pass.step * 100)}%`, 'word'); if (event.count > 1) hers(event.by, 'pass'); break
    case 'shine': hear('lantern.shine'); break
    case 'hers': pop(event.who, `${WORDS.cut.hers} ${GLASS[rpg.elementOf(event.pane)].name}`, 'word'); break
    case 'ward': hear('guard.hit'); pop('lantern', W2.ward, 'word'); break
    case 'nobody': pop(event.at, W2.nobody, 'word'); break
    case 'rekindle': hear('lantern.rekindle'); hers(event.who, 'rise'); break
    case 'draw': hear('lantern.draw-in'); break
    case 'guard': hear('guard.up'); break
    case 'decoy': pop(event.who, W2.decoy, 'word'); break
    case 'heal': hear('heal'); if (event.amount) pop(event.at, `+${event.amount}`, 'good'); if (event.amount >= event.left) hers(event.at, 'rise'); break
    case 'offer': hear('bloom.ready'); sound.music(null); break
    case 'bloom': hear('bloom.full'); for (const foe of seen.foes) if (event.left[foe.id] !== undefined && foe.id in event.left) pop(foe.id, String(event.amount), 'weak'); break
    case 'rise': hear('foe.shut'); break
    case 'swing': hear('foe.windup'); teach('swing', holder); break
    case 'nip': case 'blow': case 'bolt': {
      const lantern = event.on === 'lantern', aimed = event.is === 'blow' ? 'lantern' : event.at, guarded = event.on !== aimed || !!seen.heroes.find((one) => one.id === event.on)?.guards.length
      hear(event.is === 'nip' ? 'foe.small' : 'foe.blow'); hear(guarded ? 'guard.hit' : lantern ? 'lantern.hit' : 'hurt')
      pop(event.on, `−${event.amount}`, 'loss'); if (guarded && said.saver !== event.on) pop(event.on, W.covered, 'word')
      said.saver = null
      if (event.is === 'blow' && lantern) teach('blow', holder)
      break
    }
    case 'floored': {
      // The first time it happens, a friend says why (HR32): the first of the five still on her feet who isn't her.
      hear('hurt.dazzled'); pop(event.who, W.floored, 'word')
      const friend = rpg.standing(seen.heroes).find((one) => one.id !== event.who && !one.dazzled)?.id
      if (!teach('floored', friend ?? event.who)) hers(event.who, 'fall')
      break
    }
    case 'crack': hear('hit.dull'); pop(event.who, `−${event.amount}`, 'plain'); break
    case 'dark': hear('lantern.hit'); pop('lantern', W.dark, 'word'); break
    case 'home': {
      const foe = seen.foes.find((one) => one.id === event.who); hear(foe?.masks ? 'freed' : 'foe.home')
      if (foe?.masks) speak(foe.id, lines.rival(foe.slot, 'home'))
      break
    }
    case 'guttered': { hear('guttered'); const friend = seen.heroes.find((one) => one.health > 0 && one.id !== event.who); if (many && friend && !teach('guttered', friend.id)) hers(event.who, 'fall'); break }
    // A coven's rule, and what each of them does with it.
    case 'tide': pop('lantern', event.low ? W2.ebb : W2.flow, 'word'); break
    case 'locked': pop(event.who, W2.locked, 'loss'); break
    case 'unlocked': for (const id of event.who) pop(id, W2.unlocked, 'word'); break
    case 'popped': pop(event.who, W2.popped, 'word'); break
    case 'faces': if (!rule) pop(event.who, W2.faces, 'word'); break
    case 'heat': pop(event.who, event.heat ? W2.heat : W2.burnt, 'loss'); break
    case 'spotlight': pop(event.who, W2.spotlight, 'loss'); break
    case 'frozen': pop(event.who, event.slow ? W2.slow : W2.frozen, 'loss'); break
    case 'thaw': pop(event.who, W2.thaw, 'word'); break
    case 'gust': pop(event.who, W2.gust, 'loss'); break
    case 'root': pop(event.who, W2.root, 'loss'); break
    case 'mended': pop(event.who, `+${event.amount}`, 'loss'); break
    case 'footing': pop(event.who, W2.footing, 'loss'); break
    case 'spite': pop(event.who, W2.spite, 'loss'); break
    case 'sly': pop(event.who, W2.sly, 'loss'); break
    case 'sapped': if (event.amount) pop(event.who, W2.sapped, 'loss'); break
    case 'shelter': pop(event.who, W2.shelter, 'word'); break
    // A kind's habit (docs/foes.md, "The kinds").
    case 'drain': hear('lantern.hit'); pop('lantern', `−${event.amount}`, 'loss'); break
    case 'called': pop(event.at, WORDS.kinds.called, 'loss'); break
  }
}
