// HR32 on the screen (the battle spec, "One new idea a fight"; #454): her opening's going again stamped Kindle, a friend saying why
// when one of the five is floored, and a Lieutenant's coven named as her first mask cracks.
import * as rpg from '@farm/rules/battle'
import { describe, expect, it, vi } from 'vitest'
import { NO_LINES } from './lines'
import { SILENT } from './sound'
import { nothingSaid, tell, type Teller } from './tell'
import { CAST, FIVE } from './testing'
import { GLASS } from './theme'
import { WORDS } from './words'

const heroes = FIVE.map((id) => rpg.fighterOf(id, CAST.fighter(id).sheet))
const fight = (encounter: string, more: Partial<rpg.Order> = {}): rpg.Fight => rpg.prepare({ party: [...FIVE], bonds: [], encounter, seed: 3, heroes, panes: [], ...more })
const teller = (): Teller & { pop: ReturnType<typeof vi.fn>; teach: ReturnType<typeof vi.fn> } => ({ lines: NO_LINES, sound: SILENT, pop: vi.fn(), teach: vi.fn(() => true), speak: vi.fn() })

describe('one new idea a fight, on the screen', () => {
  it('stamps her opening\'s going again Kindle', () => {
    const alone = rpg.prepare({ party: [FIVE[0]!], bonds: [], encounter: 'first', seed: 3, heroes: [rpg.aloneOf(FIVE[0]!, CAST.fighter(FIVE[0]!).sheet)], panes: [] }), to = teller()
    tell({ is: 'again', who: FIVE[0]! }, alone, nothingSaid(), to)
    expect(to.pop).toHaveBeenCalledWith(FIVE[0], WORDS.fight.kindle, 'word'); expect(WORDS.fight.kindle).toBe('Kindle')
  })
  it('has a friend say why one of the five went down: the first still on her feet who isn\'t her', () => {
    const seen = fight('five'), to = teller(), down = seen.heroes[0]!
    down.dazzled = true
    tell({ is: 'floored', who: down.id }, seen, nothingSaid(), to)
    expect(to.teach).toHaveBeenCalledWith('floored', seen.heroes[1]!.id)
  })
  it('stamps a Lieutenant\'s coven on her as her first mask cracks, once', () => {
    const seen = fight('chapter', { leads: [{ slot: '', coven: 'storm', rank: 'lieutenant' }] }), she = seen.foes.find((one) => one.masks)!, said = nothingSaid(), to = teller()
    expect(she.masks).toHaveLength(2)
    tell({ is: 'mask', who: she.id, mask: 1, element: she.element, amount: 4, left: 30 }, seen, said, to)
    expect(to.pop).toHaveBeenCalledWith(she.id, GLASS.storm.name, 'word')
    to.pop.mockClear(); tell({ is: 'mask', who: she.id, mask: 1, element: she.element, amount: 4, left: 30 }, seen, said, to)
    expect(to.pop).not.toHaveBeenCalledWith(she.id, GLASS.storm.name, 'word')
  })
})
