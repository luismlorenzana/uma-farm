// What the screen should show once one event has landed. The rules have already played the whole step; the picture catches up, one
// event at a time. When the last one's been seen the screen takes the rules' own state, so anything left out here is only late.
import * as rpg from '@farm/rules/battle'

type Fight = rpg.Fight
export function reflect(view: Fight, event: rpg.FightEvent, now: Fight): Fight {
  const foe = (id: string, change: Partial<rpg.Foe>, from = view): Fight => ({ ...from, foes: from.foes.map((one) => (one.id === id ? { ...one, ...change } : one)) })
  const hero = (id: string, change: Partial<rpg.Hero>, from = view): Fight => ({ ...from, heroes: from.heroes.map((one) => (one.id === id ? { ...one, ...change } : one)) })
  const later = (id: string) => now.heroes.find((one) => one.id === id)
  /** Costs and gifts of Breath, and rings, have no event of their own. */
  const breath = (from = view): Fight => ({ ...from, heroes: from.heroes.map((one) => ({ ...one, breath: later(one.id)?.breath ?? one.breath })) })
  /** A little more Light than there was. */
  const brighter = (more: number, from = view): Fight => light(Math.min(from.light.most, from.light.now + more), from)
  const light = (left: number, from = view): Fight => ({ ...from, light: { ...from.light, now: left } })
  /** She has had her move, so she's out of this round's line. */
  const moved = (id: string, from = view): Fight => { const at = from.line.indexOf(id); return at < 0 ? from : { ...from, line: from.line.filter((_, i) => i !== at) } }
  /** Whatever only stood because of her mask, or because of her. */
  const gone = (id: string, from: Fight): Fight => ({ ...from, locked: [], spot: null, heroes: from.heroes.map((one) => ({ ...one, frozen: false })), foes: from.foes.filter((one) => !one.id.startsWith(`${id}~`)) })
  const used = (from: Fight): Fight => ({ ...from, lantern: { ...from.lantern, used: true } })
  switch (event.is) {
    case 'round': return { ...view, round: event.n, line: [], lantern: { used: false, drawn: false, free: view.lantern.free }, wash: null, unlit: false, spot: null, ebb: false }
    case 'turn': return { ...hero(event.who, { dazzled: false, guards: [], answers: 0 }), turn: event.who, line: now.line, again: false, offer: false, tint: null, marked: event.who, chain: { count: 0, held: [event.who] } }
    case 'hit': return { ...foe(event.at, { health: event.left, startled: false }, breath()), tint: null }
    case 'opened': return foe(event.who, { trouble: now.foes.find((one) => one.id === event.who)?.trouble ?? null })
    case 'trouble': return foe(event.who, { trouble: event.trouble })
    case 'dazzled': return foe(event.who, { dazzled: true, swinging: false })
    case 'full-colour': case 'duo': return hero(event.who, { ring: 0 })
    case 'mask': {
      const next = now.foes.find((one) => one.id === event.who)
      const cracked = foe(event.who, { mask: event.mask, element: event.element, health: event.left, most: next?.most ?? event.left, dazzled: false, wary: true, trouble: null, states: {}, heat: next?.masks?.[event.mask]?.rule === 'flame' && next.masks[event.mask]!.how === 'wild' ? rpg.LEADS.flame.hot : 0 })
      return gone(event.who, cracked)
    }
    case 'answered': {
      const done: Fight = { ...view, deal: null, dealer: null }, { offer } = rpg.NUMBERS
      if (event.how === 'know') { const her = view.foes.find((one) => one.id === view.dealer); return { ...(her ? foe(her.id, { health: Math.min(her.health, Math.round(her.most * offer.known)), dazzled: true, wary: false }, done) : done), noticed: false } }
      if (event.how === 'refuse') return done
      return event.mask === 1 ? { ...brighter(offer.light, done), panes: [] } : { ...done, heroes: view.heroes.map((one) => ({ ...one, health: Math.max(one.health, Math.round(one.most.health * offer.health)), breath: Math.min(one.breath, offer.breath), dazzled: false })) }
    }
    case 'pass': return { ...breath(), turn: event.to, marked: event.to, again: false, offer: false, tint: null, chain: { count: event.count, held: [...view.chain.held, event.to] } }
    case 'guard': return hero(event.who, { guards: event.guards }, breath())
    case 'heal': return hero(event.at, { health: event.left, dazzled: false }, breath())
    case 'warm': return { ...view, heroes: view.heroes.map((one) => ({ ...one, health: event.left[one.id] ?? one.health })) }
    case 'state': {
      const change = <T extends { id: string; states: rpg.States }>(one: T): T => {
        if (one.id !== event.at) return one
        const { [event.state]: _, [rpg.UNDOES[event.state]]: __, ...rest } = one.states
        return { ...one, states: event.turns ? { ...rest, [event.state]: event.turns } : rest }
      }
      return { ...breath(), heroes: view.heroes.map(change), foes: view.foes.map(change) }
    }
    case 'shine': {
      const cut = rpg.cutOf(event.pane), element = rpg.elementOf(event.pane)
      return light(event.left, used({ ...view, ...(cut === 'wide' ? { wash: element } : cut === 'ward' ? { ward: element } : { tint: event.pane }) }))
    }
    case 'ward': return { ...view, ward: null }
    case 'hers': return { ...view, line: now.line, unlit: now.unlit, foes: view.foes.map((one) => ({ ...one, aim: now.foes.find((other) => other.id === one.id)?.aim ?? one.aim })), heroes: view.heroes.map((one) => ({ ...one, double: later(one.id)?.double ?? false })) }
    case 'nobody': return moved(event.by, event.at === 'lantern' ? view : hero(event.at, { double: false }))
    case 'rekindle': return light(event.left, used(hero(event.who, { health: event.health, dazzled: false })))
    case 'draw': return { ...view, lantern: { ...view.lantern, used: true, drawn: true } }
    case 'bloom': return { ...view, offer: false, foes: view.foes.map((one) => ({ ...one, health: event.left[one.id] ?? one.health, dazzled: false, swinging: false, trouble: null })) }
    case 'rise': return moved(event.who, foe(event.who, { dazzled: false, trouble: null, wary: !event.bare }))
    case 'open': return foe(event.who, { wary: false })
    case 'doze': return moved(event.who, foe(event.who, { trouble: null }))
    case 'crack': return foe(event.who, { health: event.left })
    case 'mended': return foe(event.who, { health: event.left })
    case 'home': return view.foes.find((one) => one.id === event.who)?.masks ? gone(event.who, foe(event.who, { health: 0 })) : foe(event.who, { health: 0 })
    case 'swing': return moved(event.by, foe(event.by, { swinging: true }))
    case 'nip': case 'blow': case 'bolt': {
      const from = moved(event.by, event.is === 'blow' ? foe(event.by, { swinging: false }) : event.is === 'bolt' ? foe(event.by, { bolt: false }) : view)
      return event.on === 'lantern' ? light(event.left, from) : hero(event.on, { health: event.left }, from)
    }
    case 'sapped': return hero(event.who, { breath: Math.max(0, (view.heroes.find((one) => one.id === event.who)?.breath ?? 0) - event.amount) })
    case 'floored': return hero(event.who, { dazzled: true, guards: [] })
    case 'guttered': return hero(event.who, { health: 0, dazzled: false, guards: [], states: {}, frozen: false })
    case 'dark': return light(event.left)
    case 'asked': return { ...view, offer: false }
    case 'spoke': return { ...view, asking: event.well ? view.asking : null }
    case 'thanks': return light(event.left, { ...view, asking: null, panes: now.panes })
    case 'decoy': return { ...view, foes: view.foes.map((one) => (one.swinging ? one : { ...one, aim: event.who })) }
    // What a coven's rule does.
    case 'tide': return { ...view, ebb: event.low }
    case 'locked': return { ...view, locked: [...view.locked, event.who] }
    case 'unlocked': {
      // Bought back it's the whole step, and it costs. Knocked out of her, it's free.
      const open = { ...view, locked: view.locked.filter((one) => !event.who.includes(one)) }
      return now.events.length === 1 ? light(now.light.now, used(open)) : open
    }
    case 'faces': {
      // She's in a new place among them. Everybody who was here is as she was; whoever's new comes in whole.
      const old = new Map(view.foes.map((one) => [one.id, one])), her = `${event.who}~`
      const shown = now.foes.filter((one) => old.has(one.id) || one.id.startsWith(her)).map((one) => (one.id.startsWith(her) && !one.id.includes('root') ? { ...one, health: 1 } : old.get(one.id) ?? one))
      return { ...view, foes: [...shown, ...view.foes.filter((one) => !one.id.startsWith(her) && !shown.some((other) => other.id === one.id))] }
    }
    case 'popped': return foe(event.who, { health: 0 })
    case 'heat': return foe(event.who, { heat: event.heat })
    case 'spotlight': return foe(event.by, { aim: event.who }, { ...view, spot: event.who })
    case 'frozen': return hero(event.who, { frozen: !event.slow })
    case 'thaw': return moved(event.who, hero(event.who, { frozen: false }))
    case 'gust': return { ...view, line: now.line }
    case 'root': { const root = now.foes.find((one) => one.id === event.who); return root ? { ...view, foes: [...view.foes.filter((one) => one.id !== event.who), { ...root, health: root.most }] } : view }
    case 'footing': return foe(event.who, { footing: false })
    case 'sly': return foe(event.who, { aim: event.at })
    case 'shelter': return moved(event.who, foe(event.who, { covers: event.whom }))
    case 'drain': return light(event.left)
    case 'called': return foe(event.who, { called: event.at, aim: event.at })
    case 'flourish': return event.which === 'hums' || event.which === 'pickpocket' ? brighter(rpg.NUMBERS.flourish[event.which], breath()) : breath()
    case 'keepsake': return event.which === 'lamplight' ? brighter(rpg.NUMBERS.keepsake.lamplight) : breath()
    case 'again': return { ...view, again: true }
    case 'offer': return { ...view, offer: true }
    case 'offered': return { ...view, deal: event.mask, dealer: event.who }
    case 'spite': case 'saved': case 'foe-again': case 'won': case 'lost': return view
  }
}
