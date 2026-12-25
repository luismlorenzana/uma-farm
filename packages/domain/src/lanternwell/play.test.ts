import { describe, expect, it } from 'vitest'
import { regionalPhaseKey } from '../region/turn'
import { parseCampaign, type LanternwellEdition } from './campaign'
import type { LanternwellChapter, LanternwellPerson } from './catalog'
import { lotId } from './home'
import { beginHollow, hollowStep } from './hollow'
import { activeNode, chapterAccess, makeLanternwellRules, newLanternwellPlay,
  reduceLanternwell, type LanternwellCommand } from './play'

const actors: LanternwellPerson[] = Array.from({ length: 8 }, (_, i) => ({
  id: 'actor-' + i, name: 'Resident ' + i, quarter: 'quarter-0', team: 1, romance: i !== 1,
}))
const chapter = (id: string, order: number, kind: LanternwellChapter['kind'], battles: number,
  area: string, leads: string[], needs: string[] = []): LanternwellChapter => (
  { id, order, act: order < 2 ? 1 : 2, kind, battles, area, leads, needs, cast: leads }
)
const edition: LanternwellEdition = {
  source: 'draft', version: 1,
  areas: [
    ...Array.from({ length: 5 }, (_, i) => ({ id: 'quarter-' + i, kind: 'quarter' as const, name: 'Quarter ' + i })),
    { id: 'lantern-house', kind: 'house', name: 'Lantern House' },
    { id: 'hollow-home', kind: 'hollow', name: 'Home Hollow' },
    { id: 'east', kind: 'city', name: 'East' },
    { id: 'hollow-east', kind: 'hollow', city: 'east', name: 'East Hollow' },
  ],
  places: [
    { id: 'well', kind: 'well', area: 'lantern-house', name: 'Well' },
    { id: 'home-hollow-gate', kind: 'hollow', area: 'hollow-home', name: 'Home Gate' },
    { id: 'east-hollow-gate', kind: 'hollow', area: 'hollow-east', name: 'East Gate' },
    { id: 'east-station', kind: 'station', area: 'east', name: 'East Station' },
    { id: 'east-base', kind: 'base', area: 'east', name: 'East Base' },
  ],
  people: actors, teams: [{ number: 1, city: 'east', leader: 'actor-0' }],
  chapters: [
    chapter('bloom', 1, 'bloom', 1, 'hollow-home', ['actor-0']),
    chapter('operation', 2, 'op', 2, 'hollow-east', actors.map(actor => actor.id), ['bloom']),
    chapter('base', 3, 'base', 0, 'east', actors.map(actor => actor.id), ['operation']),
  ],
}

const rules = makeLanternwellRules(edition)
function setup() {
  let play = newLanternwellPlay(rules)
  const send = (command: LanternwellCommand) => { play = reduceLanternwell(rules, play, command); return play }
  const phase = () => regionalPhaseKey(play.home.turn)
  const skipToStop = (choice: 'gate' | 'convoy') => {
    send({ kind: 'skip', node: 'opening' })
    send({ kind: 'choose', node: 'choice', option: choice })
    send({ kind: 'skip', node: choice })
  }
  const win = (front: number) => {
    const frontId = 'front-' + front
    send({ kind: 'deploy', node: 'camp-' + front })
    send({ kind: 'fight', node: frontId, action: { kind: 'light' } })
    for (let moves = 0; play.active!.battle!.state.result === 'active' && moves < 40; moves++) {
      const fight = play.active!.battle!.state
      const fighter = fight.fighters.find(actor => actor.health && !actor.acted)!
      const target = fight.enemies.find(enemy => enemy.health)!
      send({ kind: 'fight', node: frontId,
        action: { kind: fight.focus ? 'technique' : 'strike', actor: fighter.id, target: target.id } })
    }
    expect(play.active!.battle!.state.result).toBe('victory')
    send({ kind: 'advance-front', node: frontId })
  }
  return { send, win, phase, skipToStop, get play() { return play } }
}

describe('Lanternwell integrated play', () => {
  it('preserves spent Home actions through a solo win, rewards once, and resumes the ordinary Home pass', () => {
    const game = setup()
    for (let i = 0; i < 2; i++) game.send({ kind: 'work', phase: game.phase(), farm: 'quarter-0', job: 'gather' })
    const home = game.play.home
    expect(home.turn.spent).toBe(2)
    game.send({ kind: 'start', chapter: 'bloom' })
    expect(game.play.active?.entry).toMatchObject({ place: 'well', phase: game.phase(), spent: 2 })
    game.skipToStop('gate')
    game.win(1)
    game.send({ kind: 'finish', node: 'ending' })
    expect(game.play.home).toBe(home)
    expect(game.play.journal.bloom?.followup).toBe('actor-0')
    expect(() => game.send({ kind: 'finish', node: 'ending' })).toThrow()
    game.send({ kind: 'home-advance', phase: game.phase() })
    game.send({ kind: 'followup', phase: game.phase(), chapter: 'bloom' })
    expect(game.play.home.bonds['actor-0']?.trust).toBe(1)
    expect(() => game.send({ kind: 'followup', phase: game.phase(), chapter: 'bloom' })).toThrow()
  })

  it('checks the Road route and settles a two-front operation once, returning to the exact checkpoint', () => {
    const game = setup()
    expect(chapterAccess(rules, game.play, edition.chapters[1]!)).toBe('Needs chapters')
    game.send({ kind: 'start', chapter: 'bloom' })
    game.skipToStop('gate')
    game.win(1)
    game.send({ kind: 'finish', node: 'ending' })
    const home = game.play.home
    expect(chapterAccess(rules, game.play, edition.chapters[1]!)).toBe('Travel required')
    expect(() => game.send({ kind: 'travel', place: 'east-hollow-gate' })).toThrow()
    game.send({ kind: 'travel', place: 'east-station' })
    game.send({ kind: 'start', chapter: 'operation' })
    game.skipToStop('convoy')
    const first = rules.scripts.get('operation')?.nodes.find(node => node.id === 'front-1')
    expect(first?.kind === 'encounter' && first.fighters).toHaveLength(5)
    game.win(1)
    expect(game.play.journal.operation).toBeUndefined()
    game.win(2)
    game.send({ kind: 'travel', place: 'east-base' })
    game.send({ kind: 'finish', node: 'ending' })
    expect(game.play.road.stop).toBe('east-station')
    expect(game.play.journal.operation?.fronts).toHaveLength(2)
    expect(game.play.home).toBe(home)
    game.send({ kind: 'travel', place: 'east-base' })
    game.send({ kind: 'start', chapter: 'base' })
    game.skipToStop('gate')
    game.send({ kind: 'finish', node: 'ending' })
    expect(game.play.road.opened.east).toBe('base')
  })

  it('uses exact available stock for gear and keeps a retry and replay on the frozen encounter inputs', () => {
    const game = setup()
    game.send({ kind: 'home-advance', phase: game.phase() })
    const ore = lotId('quarter-0', 'ore', 1)
    game.send({ kind: 'work', phase: game.phase(), farm: 'quarter-0', job: 'smelt', lot: ore })
    const iron = lotId('quarter-0', 'iron', 1)
    game.send({ kind: 'reserve', lot: iron, count: 1 })
    game.send({ kind: 'start', chapter: 'bloom' })
    game.skipToStop('gate')
    const order = { kind: 'craft' as const, node: 'camp-1', actor: 'actor-0', lot: iron, gear: 'blade' as const }
    expect(() => game.send(order)).toThrow('exact lot')
    expect(game.play.fittings).toBe(1)
    game.send({ kind: 'reserve', lot: iron, count: 0 })
    expect(() => game.send({ ...order, gear: 'charm' })).toThrow('exact lot')
    game.send(order)
    expect(game.play.home.lots[iron]?.quantity).toBe(0)
    expect(() => game.send(order)).toThrow()
    game.send({ kind: 'deploy', node: 'camp-1' })
    const first = game.play.active!.battle!.input
    expect(first.fighters[0]?.power).toBe(4)
    game.send({ kind: 'fight', node: 'front-1', action: { kind: 'light' } })
    for (let i = 0; i < 8 && game.play.active?.battle?.state.result === 'active'; i++) {
      game.send({ kind: 'fight', node: 'front-1', action: { kind: 'guard', actor: 'actor-0', target: 'lantern' } })
    }
    const battle = game.play.active!.battle!
    expect(battle.state.result).toBe('defeat')
    expect(battle.actions.reduce(hollowStep, beginHollow(battle.input))).toEqual(battle.state)
    game.send({ kind: 'retry', node: 'front-1' })
    expect(game.play.active!.battle!.state).toEqual(beginHollow(first))
    expect(game.play.fittings).toBe(0)
  })

  it('runs one crew shift per quarter, rolls over the shared night, and enforces courtship eligibility', () => {
    const game = setup()
    game.send({ kind: 'work', phase: game.phase(), farm: 'quarter-0', job: 'plant' })
    game.send({ kind: 'crew', farm: 'quarter-0', job: 'tend' })
    expect(() => game.send({ kind: 'visit', phase: game.phase(), actor: 'actor-1', visit: 'court' })).toThrow('Courtship is unavailable for this resident.')
    const morning = game.phase()
    game.send({ kind: 'home-advance', phase: morning })
    expect(() => game.send({ kind: 'home-advance', phase: morning })).toThrow()
    for (let index = 0; index < 9; index++) game.send({ kind: 'home-advance', phase: game.phase() })
    expect(game.play.home.turn.phase).toBe('night')
    expect(Object.values(game.play.home.farms).every(farm => farm.shift === 1)).toBe(true)
    game.send({ kind: 'start', chapter: 'bloom' })
    game.skipToStop('convoy')
    game.win(1)
    game.send({ kind: 'finish', node: 'ending' })
    expect(game.play.home.turn.phase).toBe('night')
    game.send({ kind: 'home-advance', phase: game.phase() })
    game.send({ kind: 'work', phase: game.phase(), farm: 'quarter-0', job: 'harvest' })
    expect(game.play.home.lots[lotId('quarter-0', 'greens', 2)]?.quantity).toBe(2)
  })

  it('uses stronger romance bonuses for new battles while past front inputs remain unchanged', () => {
    const game = setup()
    const onward = () => game.send({ kind: 'home-advance', phase: game.phase() })
    function nextFirstMorning() {
      do { onward() } while (game.play.home.turn.index !== 0 || game.play.home.turn.phase !== 'morning')
    }
    for (let i = 0; i < 3; i++) {
      game.send({ kind: 'visit', phase: game.phase(), actor: 'actor-0', visit: 'talk' })
      nextFirstMorning()
    }
    game.send({ kind: 'start', chapter: 'bloom' })
    game.skipToStop('gate')
    game.send({ kind: 'deploy', node: 'camp-1' })
    const frozen = game.play.active!.battle!.input
    expect(frozen.fighters[0]).toMatchObject({ hp: 14, guard: 1 })
    game.send({ kind: 'visit', phase: game.phase(), actor: 'actor-0', visit: 'court' })
    onward()
    game.send({ kind: 'visit', phase: game.phase(), actor: 'actor-0', visit: 'date' })
    expect(game.play.active!.battle!.input).toEqual(frozen)
    expect(activeNode(rules, game.play.active!)?.kind).toBe('encounter')
  })

  it('rejects public encounters and published scripts with missing prerequisite coverage', () => {
    const solo = rules.scripts.get('bloom')!
    expect(() => parseCampaign({ version: 1, scripts: [solo] }, edition)).not.toThrow()
    expect(() => parseCampaign({ version: 1, scripts: [rules.scripts.get('operation')!] }, edition)).toThrow('prerequisite')
    const nodes = solo.nodes.map(node => node.kind === 'encounter' ? { ...node, place: 'well' } : node)
    expect(() => parseCampaign({ version: 1, scripts: [{ ...solo, nodes }] }, edition)).toThrow('outside its Hollow')
  })
})

it.each([true, false])('reads a completed prerequisite choice after reopening (%s)', tookFlag => {
  const catalog: LanternwellEdition = { ...edition, chapters: [
    { ...edition.chapters[0]!, kind: 'free', battles: 0, area: 'lantern-house' },
    { ...edition.chapters[1]!, kind: 'free', battles: 0, area: 'lantern-house' },
  ] }
  const scripts = [
    { chapter: 'bloom', entry: 'well', start: 'question', nodes: [
      { id: 'question', kind: 'choice', prompt: 'Is the gate clear?', options: [
        { id: 'clear', label: 'Clear', next: 'ending', stance: 'guard', flag: 'bloom:clear' },
        { id: 'blocked', label: 'Blocked', next: 'ending', stance: 'focus' },
      ] },
      { id: 'ending', kind: 'ending' },
    ] },
    { chapter: 'operation', entry: 'well', start: 'opening', nodes: [
      { id: 'opening', kind: 'scene', next: 'condition', lines: [{ text: 'The search begins.' }] },
      { id: 'condition', kind: 'condition', flag: 'bloom:clear', yes: 'open-road', no: 'long-road' },
      { id: 'open-road', kind: 'ending' },
      { id: 'long-road', kind: 'ending' },
    ] },
  ]
  const invalid = { ...catalog, chapters: catalog.chapters.map(row => ({ ...row, needs: [] })) }
  expect(() => parseCampaign({ version: 1, scripts }, invalid)).toThrow('cannot read flag bloom:clear')
  const accepted = { ...catalog, campaign: parseCampaign({ version: 1, scripts }, catalog) }
  const checkedRules = makeLanternwellRules(accepted, 6)
  const commands: LanternwellCommand[] = [
    { kind: 'open-route', chapter: 'bloom' },
    { kind: 'choose', node: 'question', option: tookFlag ? 'clear' : 'blocked' },
    { kind: 'finish', node: 'ending' },
    { kind: 'open-route', chapter: 'operation', returnTo: '/lanternwell/home/lantern-house/well' },
    { kind: 'next', node: 'opening' },
  ]
  const replay = () => commands.reduce((state, command) => reduceLanternwell(checkedRules, state, command), newLanternwellPlay(checkedRules))
  const reopened = replay()
  expect(reopened.active?.node).toBe(tookFlag ? 'open-road' : 'long-road')
  expect(reopened.active?.entry.returnTo).toBe('/lanternwell/home/lantern-house/well')
  expect(reopened.home).toEqual(newLanternwellPlay(checkedRules).home)
  expect(replay()).toEqual(reopened)
})
