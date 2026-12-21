import { expect, it } from 'vitest'
import { canonicalLanternwell, dateKey, DAYS_PER_YEAR, homeBirthday, homeSceneFor, homeStoryOptions, makeLanternwellRules, MAX_SPARK, newLanternwellPlay,
  LANTERNWELL_PUBLIC_DAYS, lanternwellCommandsFor, lanternwellCompatibility, parseLanternwellBook, parseLanternwellEdition, reduceLanternwell, regionalPhaseKey, type LanternwellCommand, type LanternwellPlay } from '@farm/domain'
import { homeStoryEdition } from './release-fixtures'

const actor = 'reed'
const edition = homeStoryEdition()
const rules = makeLanternwellRules(edition, 7, 'canon')

function player(startRules = rules) {
  const blank = newLanternwellPlay(startRules)
  const initial: LanternwellPlay = { ...blank, home: { ...blank.home,
    bonds: { [actor]: { trust: 3, romance: 4, spouse: 0, spark: 31 } },
    storyLog: [
      { actor, event: 'first', scene: 'reed-intro', key: 'introduced' },
      { actor, event: 'courtship', scene: 'reed-courtship', key: 'confession' },
    ],
  } }
  const journal: LanternwellCommand[] = []
  let state = initial
  const send = (command: LanternwellCommand) => {
    state = reduceLanternwell(startRules, state, command)
    journal.push(command)
  }
  const phase = () => regionalPhaseKey(state.home.turn)
  const advance = () => send({ kind: 'home-advance', phase: phase() })
  const next = () => {
    const run = state.home.activeStory!
    send({ kind: 'next-home-story', key: run.key, line: run.line })
  }
  const choose = (answer: string) => {
    const run = state.home.activeStory!
    send({ kind: 'answer-home-story', key: run.key, line: run.line, answer })
  }
  const open = (scene: string, day?: number, current = true) => send({
    kind: 'start-home-story', actor, scene, day, phase: phase(), ...(current && { calendar: 1 as const }),
  })
  const untilNight = () => { while (state.home.turn.phase !== 'night') advance() }
  const book = (current = true) => {
    send({ kind: 'book-date', actor, day: 1, phase: phase() })
    untilNight()
    open('reed-date-invitation', 1, current)
  }
  const reload = () => {
    const replay = journal.reduce((play, command) => reduceLanternwell(startRules, play, command), initial)
    expect(replay).toEqual(state)
    state = replay
  }
  return { send, phase, next, choose, open, untilNight, advance, book, reload, get play() { return state } }
}

it.each([
  ['prebooked', 'stay'], ['prebooked', 'decline'], ['direct', 'stay'], ['direct', 'decline'],
] as const)('resumes a %s %s and settles at the exact closing line', (mode, outcome) => {
  const game = player()
  const key = mode === 'direct' ? 'chosen:1' : dateKey(actor, 1)
  if (mode === 'prebooked') game.book()
  else game.send({ kind: 'choose-home-date', actor, place: 'cafe', scene: 'reed-date-invitation', phase: game.phase(), instance: 1 })
  expect(game.play.home.bonds.reed).toMatchObject({ romance: 4, spark: 31 })
  expect(game.play.home.activeDate).toBe(key)
  game.next()
  game.reload()
  expect(game.play.home.activeStory).toMatchObject({ line: 1, event: 'invitation' })
  game.choose(outcome)
  expect(game.play.home.bonds.reed).toMatchObject({ romance: 4, spark: 31 })
  expect(game.play.home.dates?.[key]?.result).toBeUndefined()
  expect(game.play.home.activeDate).toBe(key)
  game.next()
  game.reload()
  const ending = game.play.home.activeStory!
  expect(homeSceneFor(edition, actor, ending.scene)?.lines[ending.line]).toBe(
    outcome === 'stay' ? 'See you tomorrow.' : 'The table will be here.')
  game.next()
  expect(game.play.home.turn.spent).toBe(1)
  expect(game.play.home.activeDate).toBeUndefined()
  expect(game.play.home.bonds.reed).toMatchObject(outcome === 'stay' ? { romance: 5, spark: MAX_SPARK } : { romance: 4, spark: 31 })
  expect(game.play.home.dates?.[key]?.result).toBe(outcome === 'stay' ? 'accepted' : 'declined')
  expect(() => game.send({ kind: 'next-home-story', key: ending.key, line: ending.line })).toThrow('step is unavailable')
  game.untilNight()
  game.advance()
  expect(homeStoryOptions(edition, game.play.home, actor, true).some(row => row.event === 'followup' && row.scene.id === 'reed-next-' + outcome)).toBe(true)
  game.untilNight()
  expect(homeStoryOptions(edition, game.play.home, actor, true).some(row => row.event === 'followup')).toBe(false)
  game.advance()
  expect(homeStoryOptions(edition, game.play.home, actor, true).some(row => row.event === 'followup')).toBe(false)
  expect(() => game.open('reed-next-' + outcome, 1)).toThrow('scene is unavailable')
  game.reload()
})

it('reopens an old W134 Stay journal with the original cursor and never pays its already-earned reward again', () => {
  const game = player()
  game.book(false)
  game.next()
  game.choose('stay')
  const key = dateKey(actor, 1)
  expect(game.play.home.dates?.[key]?.result).toBe('accepted')
  expect(game.play.home.bonds.reed).toMatchObject({ romance: 5, spark: MAX_SPARK })
  expect(game.play.home.activeStory).toMatchObject({ key: game.phase() + '/reed-date-stay', line: 0 })
  game.reload()
  const turn = game.play.home.turn
  game.send({ kind: 'open-route', chapter: 'first-light', returnTo: '/lanternwell/home?service=calendar' })
  game.send({ kind: 'enter-front', node: 'camp', fighters: [actor] })
  expect(game.play.home.turn).toEqual(turn)
  expect(game.play.home.bonds.reed?.spark).toBeLessThan(MAX_SPARK)
  const bond = game.play.home.bonds.reed
  const battle = game.play.active?.battle
  game.next()
  game.reload()
  expect(game.play.home.activeStory?.line).toBe(1)
  game.next()
  expect(game.play.home.bonds.reed).toEqual(bond)
  expect(game.play.home.dates?.[key]?.result).toBe('accepted')
  expect(game.play.home.turn).toEqual(turn)
  expect(game.play.active?.battle).toEqual(battle)
  game.reload()
})


const scene = (id: string, ...lines: string[]) => ({ id, place: 'cafe', lines })

function relationshipBook() {
  const previous = homeStoryEdition()
  const originalStory = previous.campaign!.homeStories![0]!
  const proposal = {
    ...scene('reed-proposal', 'There is a ring beside the lamp.'),
    choices: ['at-home', 'in-town'].map(option => ({
      id: option, label: option, scene: scene('reed-proposal-' + option, 'We will write to our friends.'),
    })),
  }
  const book = parseLanternwellEdition({ ...previous, campaign: { ...previous.campaign, homeStories: [
    { ...originalStory, lifecycle: { proposal, wedding: scene('reed-wedding', 'The house hears our vows.'),
      movingIn: scene('reed-moving-in', 'Leave my kettle on this shelf.'),
      ending: scene('reed-personal-ending', 'The lamp is ours to pass on.') } },
    ...previous.campaign!.homeStories!.slice(1),
  ], households: [{ actor, invite: scene('reed-invite', 'I can help in the house.'), nights: [
    { kind: 'regular', number: 1, night: scene('reed-evening', 'The steps are quiet.'), morning: scene('reed-morning', 'The kettle is ready.') },
    { kind: 'birthday', number: 1, night: scene('reed-birthday', 'Save a slice.'), morning: scene('reed-birthday-morning', 'The cake is still here.') },
    { kind: 'anniversary', number: 1, night: scene('reed-anniversary', 'We know these vows.'), morning: scene('reed-anniversary-morning', 'Our second year.') },
  ] }], memories: [
    { actor, track: 'wedding-night', rank: 1, scene: scene('reed-wedding-night', 'The hall is quiet now.') },
    { actor, track: 'spouse', rank: 5, scene: scene('reed-s5', 'We can give someone else the key.') },
  ] } })
  return { previous, book }
}

it('pins the proposal, wedding and move in and requires the exact settled S5 memory before the personal ending', () => {
  const { previous, book } = relationshipBook()
  expect(lanternwellCompatibility(previous, book)).toEqual({ kind: 'compatible' })
  expect(lanternwellCommandsFor(book)).toBe(9)
  expect(() => parseLanternwellBook(canonicalLanternwell(book), 'accepted', 8)).toThrow('command version 9')
  const game = player(makeLanternwellRules(book, 9, 'canon'))
  // Raise Romance to five by completing a date on the exact native command path.
  game.book()
  game.next()
  game.choose('stay')
  game.next()
  game.next()
  game.advance()
  expect(() => game.send({ kind: 'start-home-story', actor, scene: 'reed-proposal', place: 'well',
    phase: game.phase(), calendar: 1, atVenue: true })).toThrow('Home venue')
  game.send({ kind: 'start-home-story', actor, scene: 'reed-proposal', place: 'cafe', phase: game.phase(), calendar: 1, atVenue: true })
  game.choose('in-town')
  game.reload()
  expect(game.play.home.bonds.reed?.wedding).toBeUndefined()
  const choice = game.play.home.activeStory!
  game.next()
  expect(game.play.home.bonds.reed?.wedding).toBe(4)
  expect(() => game.send({ kind: 'next-home-story', key: choice.key, line: choice.line })).toThrow('step is unavailable')
  game.untilNight()
  expect(() => game.open('reed-wedding')).toThrow('scene is unavailable')
  game.advance()
  game.untilNight()
  game.advance()
  expect(() => game.open('reed-wedding')).toThrow('scene is unavailable')
  game.untilNight()
  game.open('reed-wedding')
  game.reload()
  expect(game.play.home.bonds.reed?.spouse).toBe(0)
  game.next()
  expect(game.play.home.bonds.reed).toMatchObject({ spouse: 1, marriedOn: 4 })
  expect(game.play.home.bonds.reed?.wedding).toBeUndefined()
  game.advance()
  expect(() => game.open('reed-moving-in')).toThrow('scene is unavailable')
  game.untilNight()
  game.open('reed-wedding-night')
  game.next()
  game.advance()
  game.open('reed-moving-in')
  game.reload()
  expect(game.play.home.bonds.reed?.movedIn).toBeUndefined()
  game.next()
  expect(game.play.home.bonds.reed?.movedIn).toBe(true)
  expect(game.play.home.homeParticipants).toBeUndefined()
  // Rank alone and a different scene receipt cannot unlock the terminal scene.
  const home = game.play.home
  const ranked = { ...home, turn: { ...home.turn, day: 7, spent: 0 },
    bonds: { reed: { ...home.bonds.reed!, spouse: 5 } },
    storyLog: [...home.storyLog!, { actor, event: 'memory' as const, key: 'other-rank', scene: 'other-rank', root: 'other-rank' }],
  }
  expect(homeStoryOptions(book, ranked, actor, true).some(row => row.event === 'personal-ending')).toBe(false)
  const memory = { ...ranked, turn: { ...ranked.turn, phase: 'night' as const } }
  const run = (state: typeof game.play, command: LanternwellCommand) => reduceLanternwell(makeLanternwellRules(book, 9, 'canon'), state, command)
  const start = (state: typeof game.play, id: string) => run(state, { kind: 'start-home-story', actor, scene: id,
    phase: regionalPhaseKey(state.home.turn), calendar: 1 })
  const finish = (state: typeof game.play) => run(state, { kind: 'next-home-story',
    key: state.home.activeStory!.key, line: state.home.activeStory!.line })
  const completedMemory = finish(start({ ...game.play, home: memory }, 'reed-s5'))
  const nextPass = { ...completedMemory, home: { ...completedMemory.home,
    turn: { ...ranked.turn, day: 8 } } }
  const ending = start(nextPass, 'reed-personal-ending')
  expect(homeSceneFor(book, actor, ending.home.activeStory!.scene)?.lines).toEqual(['The lamp is ours to pass on.'])
  const settled = finish(ending)
  expect(settled.home.bonds).toEqual(ending.home.bonds)
  expect(settled.home.storyLog?.filter(row => row.event === 'personal-ending')).toHaveLength(1)
  expect(() => run(settled, { kind: 'next-home-story', key: ending.home.activeStory!.key, line: 0 })).toThrow('step is unavailable')
  const nextDay = { ...settled, home: { ...settled.home, turn: { ...ranked.turn, day: 9, spent: 0 } } }
  expect(() => start(nextDay, 'reed-personal-ending')).toThrow('scene is unavailable')
  game.reload()
})

it('offers birthday and anniversary variants only on their recurring Home dates and expires the next morning', () => {
  const { book } = relationshipBook()
  const game = player(makeLanternwellRules(book, 9, 'canon'))
  game.untilNight()
  const home = game.play.home
  const birthday = homeBirthday(book, actor)!
  const ordinary = (birthday + 1) % DAYS_PER_YEAR + 1
  const wedding = ordinary + 1
  const visitKinds = (day: number, marriedOn?: number) => homeStoryOptions(book, { ...home,
    turn: { ...home.turn, day }, bonds: { [actor]: { trust: 4, romance: 5, spouse: 3, marriedOn } },
  }, actor, true).filter(row => row.event === 'household-night').map(row => row.scene.id)
  expect(LANTERNWELL_PUBLIC_DAYS).not.toContain(birthday)
  expect(visitKinds(ordinary)).toEqual(['reed-evening'])
  expect(visitKinds(birthday)).toEqual(['reed-evening', 'reed-birthday'])
  expect(visitKinds(birthday + DAYS_PER_YEAR)).toEqual(['reed-evening', 'reed-birthday'])
  expect(visitKinds(wedding, wedding)).toEqual(['reed-evening'])
  expect(visitKinds(wedding + DAYS_PER_YEAR)).toEqual(['reed-evening'])
  expect(visitKinds(wedding + DAYS_PER_YEAR, wedding)).toEqual(['reed-evening', 'reed-anniversary'])
  const morning = (day: number) => homeStoryOptions(book, { ...home, turn: { ...home.turn, phase: 'morning', day, index: 0 },
    bonds: { [actor]: { trust: 4, romance: 5, spouse: 3 } },
    storyLog: [...home.storyLog!, { actor, key: 'occasion', scene: 'reed-birthday', event: 'household-night', day: birthday }],
  }, actor, true).find(row => row.event === 'household-morning')
  expect(morning(birthday)?.scene.id).toBeUndefined()
  expect(morning(birthday + 1)?.scene.id).toBe('reed-birthday-morning')
  expect(morning(birthday + 2)).toBeUndefined()
})

it('lets an existing canon spouse read the added wedding ceremony without redoing the marriage', () => {
  const { book } = relationshipBook()
  const rules = makeLanternwellRules(book, 9, 'canon')
  const game = player(rules)
  game.untilNight()
  const priorHome = game.play.home
  const prior = { ...game.play, home: { ...priorHome, turn: { ...priorHome.turn, day: 8 },
    bonds: { reed: { ...priorHome.bonds.reed!, spouse: 3, marriedOn: 3 } } } }
  expect(homeStoryOptions(book, prior.home, actor, true).find(row => row.event === 'wedding')?.label).toBe('Remember the wedding')
  const start = reduceLanternwell(rules, prior, { kind: 'start-home-story', actor, scene: 'reed-wedding', place: 'cafe',
    phase: regionalPhaseKey(prior.home.turn), calendar: 1, atVenue: true })
  const settled = reduceLanternwell(rules, start, { kind: 'next-home-story', key: start.home.activeStory!.key, line: 0 })
  expect(settled.home.bonds.reed).toEqual(start.home.bonds.reed)
  expect(settled.home.bonds.reed).toMatchObject({ spouse: 3, marriedOn: 3 })
  expect(settled.home.storyLog?.filter(row => row.event === 'wedding')).toHaveLength(1)
  const later = { ...settled.home, turn: { ...settled.home.turn, day: 9, spent: 0 } }
  expect(homeStoryOptions(book, later, actor, true).some(row => row.event === 'wedding')).toBe(false)
})
