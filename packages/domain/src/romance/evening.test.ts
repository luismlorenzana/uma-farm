// The evening: who can spend one and which kinds open by her ladders,
// her favourite kind, the points with each factor once, the slots and festival night, the morning's invitations (who,
// how many, the weight, the same save drawing the same) and their answers, Tonight's rule, the night's step 9 and the
// save's parse. Invented ids only: the stand-ins 9000001–9000003 and 9000004 onward built here. The stand-ins are
// farmhands with a home in town (an invented one), so every day of theirs is a farm day: in front of you on the farm.
// The morning's invitations are the spouses' in their rooms.
import { describe, expect, it } from 'vitest'
import { DAYS_PER_YEAR, festivalOn } from '../farm/calendar'
import { runNight, type NightContext } from '../night/end-day'
import { parseSaveV6 } from '../save/parse-v4'
import { eveningsOn, FARMHOUSE, invitesFor, marriedCount, newLove, newRosterUma, newSave, type Love, type SaveV4 } from '../save/v4'
import type { UmaBible } from '../story/authored'
import { checkRoute } from '../story/authored'
import { illustrateOutfitDate } from '../story/illustrations'
import { atHomeInTown } from '../story/authored.fixture'
import { festivalsOf } from '../story/placeholders'
import { readScene } from '../story/scenes'
import { storyPackFrom, type StoryPack } from '../story/pack'
import { STAND_IN_FILES } from '../story/stand-in'
import { goToTown } from '../farm/actions'
import { seasonSchedule, whereOn } from '../town/town'
import { joinCast } from './meeting.fixture'
import {
  answerInvite, drawInvites, EVENING_GAMES, eveningAffordable, eveningCost, eveningHere, eveningMarks, eveningMoments, eveningPoints, eveningScene, eveningPreview, eveningRole, EVENINGS, eveningSeed, eveningSlots, eveningUmas,
  favouriteKind, homeTonight, inviteCandidates, invitedNow, inviteDue, invitePoints, inviteWeight, kindBuilt, kindOpens, kindsNow, slotsLeft, spendEvening, tonightOpens,
  outfitDatesNow,
} from './evening'
import { bar } from './love'

const AT = '2026-11-11T10:00:00.000Z'
/** The stand-in pack, each stand-in with a home in town: no day puts her out, so every day is a farm day. */
const PACK = storyPackFrom(atHomeInTown(STAND_IN_FILES))
const [ONE, TWO, THREE] = ['9000001', '9000002', '9000003']
const json = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T
const context = (story: Pick<StoryPack, 'cast' | 'bibles' | 'ties'> = PACK): NightContext => ({ story })

/** A named farm on `day`, the opening read: the stand-ins met (`joinCast`) at Friendship 0, farmhands on the farm. */
function farm(day = 3): SaveV4 {
  const fresh = { ...newSave('u1', AT), farmer: { name: 'Robin' }, calendar: { day } }
  const joined = joinCast(readScene(fresh, 'scene:1:open'), PACK)
  const roster = Object.fromEntries(Object.entries(joined.roster).map(([id, uma]) => [id, { ...uma, farmhand: uma.joined }]))
  return { ...joined, roster, today: { ...joined.today, bonds: {} } }
}
/** Not a farmhand: she lives in town, and isn't on the farm. */
function inTown(save: SaveV4, id: string): SaveV4 {
  const { farmhand: _, ...uma } = save.roster[id]!
  return { ...save, roster: { ...save.roster, [id]: uma } }
}
/** Houses enough for `n` spouses' rooms: the Farmhouse's two, then extended houses of four. */
const roomOf = (i: number) => (i < 2 ? 0 : 1 + Math.floor((i - 2) / 4))
function housed(save: SaveV4, ids: readonly string[], from = 0): SaveV4 {
  const houses = Array.from({ length: roomOf(from + ids.length - 1) + 1 }, (_, n) => save.homestead.houses[n] ?? (n === 0 ? FARMHOUSE : { name: `Invented House ${'ABCDEF'[n - 1]}`, extended: true }))
  return {
    ...save,
    love: { ...save.love, ...Object.fromEntries(ids.map((id, i) => [id, { ...newLove(), ...save.love[id], stage: 'spouse' as const, level: 0, wed: 1, house: roomOf(from + i) }])) },
    homestead: { ...save.homestead, houses, slept: houses.map((_, n) => save.homestead.slept[n] ?? 0) },
  }
}
const withLove = (save: SaveV4, love: Partial<Love>, id = ONE): SaveV4 => ({ ...save, love: { ...save.love, [id]: { ...save.love[id]!, ...love } } })
const at = (stage: Love['stage'], level: number): Pick<Love, 'stage' | 'level'> => ({ stage, level })
/** All three stand-ins at Friendship 3 (friends). */
const friends = (save: SaveV4): SaveV4 => [ONE, TWO, THREE].reduce((s, id) => withLove(s, { level: 3 }, id), save)

it('plays an authored outfit date with its existing slot, and stores the selected painting scene for replays', () => {
  const scene = 'date-look-spring'
  const event = { id: scene, outing: { activity: 'walk', label: 'A walk among blossoms' }, steps: [{ narrate: 'We took the path together.' }] }
  const { value: route, errors } = checkRoute({ events: [event] }, ONE, null, { umas: new Set([ONE]) })
  expect(errors).toEqual([])
  expect(route?.events[0]?.outfit).toBe('spring')
  const save = withLove(farm(), { stage: 'romance', level: 1 })
  expect(outfitDatesNow(save, PACK, ONE, route)).toMatchObject([{ id: scene, label: 'A walk among blossoms' }])
  expect(outfitDatesNow(withLove(farm(35), { stage: 'romance', level: 1 }), PACK, ONE, route)).toEqual([])
  expect(outfitDatesNow(friends(farm()), PACK, ONE, route)).toEqual([])
  expect(() => spendEvening(save, PACK, ONE, 'market', 100, false, { id: scene, route })).toThrow(/no longer available/)
  const played = spendEvening(save, PACK, ONE, 'walk', 100, false, { id: scene, route })
  expect(played.save.today.actions - save.today.actions).toBe(eveningCost())
  expect(played.save.library?.[ONE]?.first[`evening:walk:date:${scene}`]).toBe(save.calendar.day)
  expect(played.card.outfitDate?.id).toBe(scene)
  expect(illustrateOutfitDate(scene, event.steps)[0]).toEqual({ illustration: scene })
})
/** `n` invented spouses, 9000004 onward, home in their rooms: what the household milestones count. */
function married(save: SaveV4, n: number): SaveV4 {
  const ids = Array.from({ length: n }, (_, i) => String(9000004 + i))
  return housed({ ...save, roster: { ...save.roster, ...Object.fromEntries(ids.map((id) => [id, newRosterUma(1)])) } }, ids)
}
/** A pack whose 9000001 has these date beats only (the rest of her bible as the stand-in's). */
function packWith(games: readonly string[]): Pick<StoryPack, 'cast' | 'bibles'> {
  const bible = json(PACK.bibles.get(ONE)!) as UmaBible
  const route = bible.route!.filter((b) => b.together?.kind !== 'date')
  const dates = games.map((game, i) => ({ ...route[1]!, id: `x${i}`, together: { kind: 'date', game } })) as NonNullable<UmaBible['route']>
  return { cast: PACK.cast, bibles: new Map([[ONE, { ...bible, route: [...route, ...dates] }]]) }
}

describe('who', () => {
  it('an acquaintance (Friendship 0–2) can\'t; a friend (Friendship 3) is a hangout through her confession\'s wait and Romance 0; Romance 1 a date through the wedding\'s wait; a spouse', () => {
    expect(eveningRole(at('friendship', 0))).toBeNull()
    expect(eveningRole(at('friendship', 2))).toBeNull()
    expect(eveningRole(at('friendship', 3))).toBe('hangout')
    expect(eveningRole(at('confession', 10))).toBe('hangout')
    expect(eveningRole(at('romance', 0))).toBe('hangout')
    expect(eveningRole(at('romance', 1))).toBe('date')
    expect(eveningRole(at('proposal', 10))).toBe('date')
    expect(eveningRole(at('wedding', 10))).toBe('date')
    expect(eveningRole(at('spouse', 0))).toBe('spouse')
  })

  it('she must be in front of you: home, a farmhand on the farm on her farm day, or out in town today with you there; a spouse in her house is home', () => {
    const save = withLove(farm(), { level: 3 })
    expect(kindsNow(save, PACK, ONE)).toEqual(['walk', 'fishing', 'picnic', 'market'])
    const away = inTown(save, ONE)
    expect(homeTonight(save, ONE)).toBe(false)
    expect(homeTonight(away, ONE)).toBe(false)
    // In town: out where her schedule puts her, but not in front of you until you've gone into town.
    const outDay = seasonSchedule(PACK, ONE, 'spring').find((g) => g.at !== null)!.days[0]!
    const townDay = { ...away, calendar: { day: outDay } }
    expect(whereOn(PACK, ONE, outDay).at).not.toBeNull()
    expect(kindsNow(townDay, PACK, ONE)).toEqual([])
    expect(() => spendEvening(townDay, PACK, ONE, 'walk', 90)).toThrow('She isn’t here today.')
    expect(eveningHere(goToTown(townDay), PACK, ONE)).toBe(true)
    expect(kindsNow(goToTown(townDay), PACK, ONE)).toEqual(['walk', 'fishing', 'picnic', 'market'])
    expect(spendEvening(goToTown(townDay), PACK, ONE, 'walk', 90).save.today.evenings).toEqual([{ with: ONE, kind: 'walk' }])
    // A farmhand, on the farm on her farm day.
    const hand = { ...away, roster: { ...away.roster, [ONE]: { ...away.roster[ONE]!, farmhand: away.calendar.day } } }
    expect(kindsNow(hand, PACK, ONE)).toEqual(['walk', 'fishing', 'picnic', 'market'])
    expect(homeTonight(withLove(away, { stage: 'spouse', level: 0, wed: 1, house: 0 }), ONE)).toBe(true)
    expect(kindsNow(withLove(save, { level: 2 }), PACK, ONE)).toEqual([])
    expect(() => spendEvening(withLove(save, { level: 2 }), PACK, ONE, 'walk', 90)).toThrow('Evenings open at Friendship 3.')
  })
})

describe('the kinds', () => {
  it('opens by her ladder: hangouts at F3, crafting at R1, stargazing at R3, dance and boat at R6; cooking and the footrace aren\'t offered', () => {
    const open = (love: Pick<Love, 'stage' | 'level'>) => EVENING_GAMES.filter((k) => kindOpens(love, k) && kindBuilt(k))
    expect(open(at('friendship', 3))).toEqual(['walk', 'fishing', 'picnic', 'market'])
    expect(open(at('romance', 1))).toEqual(['walk', 'fishing', 'picnic', 'market', 'crafting'])
    expect(open(at('romance', 3))).toEqual(['walk', 'fishing', 'picnic', 'market', 'crafting', 'stargazing'])
    expect(open(at('romance', 6))).toEqual(['walk', 'fishing', 'picnic', 'market', 'crafting', 'stargazing', 'dance', 'boat'])
    expect(open(at('spouse', 0))).toEqual(['walk', 'fishing', 'picnic', 'market', 'crafting', 'stargazing', 'dance', 'boat'])
    // Opened by the ladder but not built: cooking from F3, the footrace from R9.
    expect(kindOpens(at('friendship', 3), 'cooking')).toBe(true)
    expect(kindOpens(at('romance', 9), 'footrace')).toBe(true)
    expect([kindBuilt('cooking'), kindBuilt('footrace')]).toEqual([false, false])
    expect(kindsNow(withLove(farm(), { stage: 'spouse', level: 3, wed: 1 }), PACK, ONE)).not.toContain('footrace')
    // The two evenings of their own: dates only, Dinner in town from R3 and A night in from R6; a spouse's every evening.
    expect(EVENING_GAMES).not.toContain('dinner')
    expect([kindOpens(at('romance', 2), 'dinner'), kindOpens(at('romance', 3), 'dinner'), kindOpens(at('confession', 10), 'dinner')]).toEqual([false, true, false])
    expect([kindOpens(at('romance', 5), 'night-in'), kindOpens(at('romance', 6), 'night-in'), kindOpens(at('spouse', 0), 'night-in')]).toEqual([false, true, true])
    expect(kindsNow(withLove(farm(), { stage: 'romance', level: 6 }), PACK, ONE)).toEqual(['walk', 'fishing', 'picnic', 'market', 'crafting', 'stargazing', 'dinner', 'dance', 'boat', 'night-in'])
  })

  it('names each evening\'s scene and its moment: a hangout\'s, a date\'s, and the two of their own', () => {
    expect(eveningScene('hangout', 'walk')).toBe('hangout-walk')
    expect(eveningScene('date', 'walk')).toBe('date-walk')
    expect(eveningScene('spouse', 'boat')).toBe('date-boat')
    expect(eveningScene('spouse', 'festival')).toBe('date-festival')
    expect(eveningScene('date', 'dinner')).toBe('dinner-in-town')
    expect(eveningScene('spouse', 'night-in')).toBe('a-night-in')
    expect([eveningMoments('dinner'), eveningMoments('night-in'), eveningMoments('picnic'), eveningMoments('festival'), eveningMoments('walk')])
      .toEqual([['dinner'], ['night-in'], ['picnic'], ['festival-night'], []])
  })

  it('takes 2 of the day\'s actions, never a special day\'s event actions; short of them it\'s refused and Tonight has no one', () => {
    const save = withLove(farm(), { level: 3 })
    expect(eveningCost()).toBe(2)
    expect(spendEvening(save, PACK, ONE, 'walk', 60).save.today.actions).toBe(2)
    const short = { ...save, today: { ...save.today, actions: 9 } }
    expect(eveningAffordable(short)).toBe(false)
    expect(() => spendEvening(short, PACK, ONE, 'walk', 60)).toThrow('That takes 2 actions.')
    expect(eveningUmas(short, PACK)).toEqual([])
    expect(tonightOpens(short, PACK)).toBe(false)
    expect(eveningAffordable({ ...save, today: { ...save.today, actions: 8 } })).toBe(true)
  })

  it('plays each kind as the map has it, festival night as a walk', () => {
    expect(Object.fromEntries(Object.values(EVENINGS).map((d) => [d.kind, `${d.play.kind}${d.play.mark ? `:${d.play.mark}` : ''}`]))).toEqual({
      walk: 'walk', fishing: 'cast', picnic: 'pick', market: 'pick', cooking: 'rhythm:pot', crafting: 'rhythm:hands', stargazing: 'pick', dinner: 'pick', 'night-in': 'pick', dance: 'rhythm:step',
      boat: 'rhythm:oar', footrace: 'rhythm:track', festival: 'walk',
      'morning-walk': 'walk', breakfast: 'pick', 'tea-by-the-pond': 'pick', 'flower-market': 'pick', 'sunrise-sketch': 'rhythm:hands', 'bakery-stop': 'pick',
    })
  })

  it('offers festival night only on a festival day, from Friendship 3, in its own slot', () => {
    expect(festivalOn(19)?.id).toBe('flower-show')
    const festival = withLove(farm(19), { level: 3 })
    expect(kindsNow(festival, PACK, ONE)).toEqual(['walk', 'fishing', 'picnic', 'market', 'festival'])
    expect(kindsNow(withLove(farm(20), { level: 3 }), PACK, ONE)).not.toContain('festival')
    expect(kindsNow(withLove(farm(19), { level: 2 }), PACK, ONE)).toEqual([])
    // The evening spent, festival night is still free; festival night spent, the evening still is.
    const evening = spendEvening(festival, PACK, ONE, 'walk', 70).save
    expect(kindsNow(evening, PACK, ONE)).toEqual(['festival'])
    const night = spendEvening(festival, PACK, ONE, 'festival', 70).save
    expect(kindsNow(night, PACK, ONE)).toEqual(['walk', 'fishing', 'picnic', 'market'])
    expect(() => spendEvening(night, PACK, ONE, 'festival', 70)).toThrow('Festival night is spent.')
  })

  it('her favourite kind is the date game her beats use most, walk on a tie or with none', () => {
    // The stand-in's beats: stargazing three times (R3, S5), walk twice, the rest once.
    expect(favouriteKind(PACK, ONE)).toBe('stargazing')
    expect(favouriteKind(packWith(['fishing', 'fishing', 'boat']), ONE)).toBe('fishing')
    expect(favouriteKind(packWith(['fishing', 'fishing', 'boat', 'boat']), ONE)).toBe('walk')
    expect(favouriteKind(packWith(['picnic', 'market']), ONE)).toBe('walk')
    expect(favouriteKind(packWith([]), ONE)).toBe('walk')
    // No bible (the stand-in's forager): walk.
    expect(favouriteKind(PACK, TWO)).toBe('walk')
    // A kind not offered yet still counts as hers.
    expect(favouriteKind(packWith(['cooking', 'cooking', 'walk']), ONE)).toBe('cooking')
  })
})

describe('the points', () => {
  const none = { kind: false, birthday: false, anniversary: false }
  it('pays 60, 100 or 150 by the grade; ×1.5 her kind; her birthday and her anniversary each ×1.5 more, once each; whole', () => {
    expect([eveningPoints('fine', none), eveningPoints('great', none), eveningPoints('perfect', none)]).toEqual([60, 100, 150])
    expect(eveningPoints('perfect', { ...none, kind: true })).toBe(225)
    expect(eveningPoints('great', { ...none, kind: true })).toBe(150)
    expect(eveningPoints('fine', { kind: true, birthday: true, anniversary: false })).toBe(135)
    expect(eveningPoints('perfect', { kind: true, birthday: true, anniversary: false })).toBe(338) // 337.5, half up
    expect(eveningPoints('perfect', { kind: true, birthday: true, anniversary: true })).toBe(506) // 506.25
    expect(eveningPoints('great', { ...none, anniversary: true })).toBe(150)
  })

  it('spends one: the grade, her factors, +20 for a yes, love.evening today, the slot spent and her bar', () => {
    const save = withLove(farm(), { stage: 'romance', level: 3, points: 50 })
    expect(eveningPreview(save, PACK, ONE, 'stargazing', false)).toEqual({ fine: 90, great: 150, perfect: 225 })
    expect(eveningPreview(save, PACK, ONE, 'walk', true)).toEqual({ fine: 90, great: 150, perfect: 225 })
    const { save: after, card } = spendEvening(save, PACK, ONE, 'stargazing', 95)
    expect(card).toMatchObject({ with: ONE, kind: 'stargazing', grade: 'perfect', base: 150, factors: { kind: true, birthday: false, anniversary: false }, points: 225, invite: 0 })
    expect(after.love[ONE]).toMatchObject({ points: 275, evening: 3 })
    expect(card.bar).toEqual(bar(after.love[ONE]!))
    expect(after.today.evenings).toEqual([{ with: ONE, kind: 'stargazing' }])
    expect(after.account.updatedAt).toBe(save.account.updatedAt)
    expect(() => spendEvening(after, PACK, TWO, 'walk', 50)).toThrow()
    expect(() => spendEvening(withLove(after, { level: 3 }, TWO), PACK, TWO, 'walk', 50)).toThrow('Tonight’s evening is spent.')
    expect(() => spendEvening(save, PACK, ONE, 'dance', 50)).toThrow('Not open to her yet.')
    expect(() => spendEvening(save, PACK, ONE, 'walk', 101)).toThrow('A play scores 0–100.')
  })

  it('an anniversary evening is ×1.5, not the day\'s ×2; the invitation\'s +20 is an act, so it doubles', () => {
    const wed = 5
    const save = { ...withLove(farm(wed + DAYS_PER_YEAR), { stage: 'spouse', level: 1, wed, points: 0 }), today: { ...farm().today, invites: [{ id: ONE, kind: 'stargazing' as const, answer: 'yes' as const }] } }
    expect(invitePoints(save, ONE)).toBe(40)
    const { card, save: after } = spendEvening(save, PACK, ONE, 'walk', 60)
    expect(card).toMatchObject({ grade: 'great', factors: { kind: false, anniversary: true }, points: 150, invite: 40 })
    expect(after.love[ONE]!.points).toBe(190)
    // Her birthday and her kind on top: once each.
    expect(spendEvening(save, PACK, ONE, 'stargazing', 60, true).card.points).toBe(338)
  })
})

describe('the slots', () => {
  it('one evening a day; a second on days divisible by 4 from 10 married; festival night its own', () => {
    expect([eveningsOn(12, 9), eveningsOn(12, 10), eveningsOn(13, 10), eveningsOn(16, 20)]).toEqual([1, 2, 1, 2])
    expect(eveningSlots(married(farm(12), 9))).toEqual({ evenings: 1, festival: null, vows: false })
    expect(eveningSlots(married(farm(12), 10)).evenings).toBe(2)
    expect(eveningSlots(married(farm(13), 10)).evenings).toBe(1)
    expect(eveningSlots(farm(19)).festival?.id).toBe('flower-show')
    expect(marriedCount(married(farm(), 10))).toBe(10)
    // An authored Cup on day 120 gives three slots from ten marriages.
    const cup = friends(married(farm(120), 10))
    const festivalPack = { ...PACK, world: { festivals: [{ id: 'harvest-cup', day: 30 }] } }
    const year = festivalsOf(festivalPack)
    expect(eveningMarks(cup, year).map((m) => m.slot)).toEqual(['evening', 'evening', 'festival'])
    const one = spendEvening(cup, festivalPack, ONE, 'walk', 10).save
    const two = spendEvening(one, festivalPack, TWO, 'fishing', 10).save
    expect(slotsLeft(two, year)).toEqual({ evenings: 0, festival: true })
    const three = spendEvening(two, festivalPack, THREE, 'festival', 10).save
    expect(eveningMarks(three, year).map((m) => m.spent)).toEqual([{ with: ONE, kind: 'walk' }, { with: TWO, kind: 'fishing' }, { with: THREE, kind: 'festival' }])
    // With anyone married, Tonight opens for Sleep at even with every evening spent.
    expect(tonightOpens(three, PACK)).toBe(true)
    expect(parseSaveV6(json(three)).today.evenings).toHaveLength(3)
  })

  it('an Uma may spend the day\'s second slot too; the +20 comes with her first evening only', () => {
    const save = { ...withLove(married(farm(118), 10), { level: 3 }), today: { ...farm().today, invites: [{ id: ONE, kind: 'stargazing' as const, answer: 'yes' as const }] } }
    expect(inviteDue(save, ONE)).toBe(true)
    const first = spendEvening(save, PACK, ONE, 'walk', 10)
    expect(first.card.invite).toBe(20)
    expect(inviteDue(first.save, ONE)).toBe(false)
    expect(spendEvening(first.save, PACK, ONE, 'festival', 10).card.invite).toBe(0)
  })
})

describe('invitations', () => {
  it('none but from a spouse home in her room, whose favourite kind is open to her; one a morning', () => {
    expect(inviteCandidates(farm(), PACK)).toEqual([])
    // Friends and sweethearts, farmhands on the farm, live in town: they never ask.
    expect(inviteCandidates(withLove(friends(farm()), { stage: 'romance', level: 3 }), PACK)).toEqual([])
    // Spouses in their rooms: 9000001's favourite, stargazing, is open to a spouse; the forager and fisher favour walk.
    const save = housed(farm(), [ONE, TWO, THREE])
    expect(inviteCandidates(save, PACK)).toEqual([ONE, TWO, THREE])
    // A spouse waiting for a room lives in town.
    expect(inviteCandidates(withLove(save, { house: undefined }, TWO), PACK)).toEqual([ONE, THREE])
    const drawn = drawInvites(save, PACK)
    expect(drawn.today.invites).toHaveLength(1)
    const [invite] = drawn.today.invites
    expect(invite).toMatchObject({ kind: favouriteKind(PACK, invite!.id), answer: null })
    expect(drawInvites(farm(), PACK).today.invites).toEqual([])
  })

  it('two from 10 married, never the same Uma twice; the same save draws the same', () => {
    const save = married(friends(farm(5)), 10)
    expect(invitesFor(marriedCount(save))).toBe(2)
    for (let day = 5; day < 25; day++) {
      const drawn = drawInvites({ ...save, calendar: { day } }, PACK)
      expect(drawn.today.invites).toHaveLength(2)
      expect(new Set(drawn.today.invites.map((i) => i.id)).size).toBe(2)
      expect(drawInvites({ ...save, calendar: { day } }, PACK)).toEqual(drawn)
    }
  })

  it('weights the least seen: 1 + days since her last evening (or since she arrived), up to 14', () => {
    const joined = withLove(housed(friends(farm(20)), [TWO, THREE]), { evening: 19 }, TWO)
    const save = { ...joined, roster: { ...joined.roster, [THREE]: { ...joined.roster[THREE]!, joined: 1 } } }
    expect(inviteWeight(save, TWO)).toBe(2)
    expect(inviteWeight(save, THREE)).toBe(15) // joined day 1: 19 days, held to 14
    expect(inviteWeight(joined, THREE)).toBe(1) // joined today
    expect(inviteWeight(withLove(save, { evening: 12 }, THREE), THREE)).toBe(9)
    let three = 0
    for (let n = 0; n < 400; n++) if (drawInvites({ ...save, account: { ...save.account, uid: `u${n}` } }, PACK).today.invites[0]!.id === THREE) three++
    expect(three / 400).toBeGreaterThan(0.8) // 15 of 17
    expect(three / 400).toBeLessThan(0.95)
  })

  it('Yes makes her Tonight\'s evening and pays +20 with it; Another day costs nothing; once each', () => {
    const save = { ...friends(farm()), today: { ...farm().today, invites: [{ id: TWO, kind: 'walk' as const, answer: null }] } }
    expect(invitedNow(save, TWO)).toBe(true)
    const no = answerInvite(save, TWO, 'no')
    expect(no.today.invites[0]!.answer).toBe('no')
    expect(no.love).toEqual(save.love)
    expect(invitedNow(no, TWO)).toBe(false)
    expect(() => answerInvite(no, TWO, 'yes')).toThrow('Already answered.')
    expect(() => answerInvite(save, ONE, 'yes')).toThrow('She didn’t ask today.')
    const yes = answerInvite(save, TWO, 'yes')
    expect(invitedNow(yes, TWO)).toBe(true)
    // Whatever kind you choose: the +20 with it; the ×1.5 only in her kind (walk).
    const picnic = spendEvening(yes, PACK, TWO, 'picnic', 60)
    expect(picnic.card).toMatchObject({ points: 100, invite: 20 })
    expect(picnic.save.love[TWO]!.points - save.love[TWO]!.points).toBe(120)
    expect(invitedNow(picnic.save, TWO)).toBe(false)
    const walk = spendEvening(yes, PACK, TWO, 'walk', 60)
    expect(walk.card).toMatchObject({ points: 150, invite: 20 })
    // Without a yes, no +20.
    expect(spendEvening(no, PACK, TWO, 'walk', 60).card.invite).toBe(0)
    // Yes once the evening is spent: refused.
    expect(() => answerInvite(spendEvening(save, PACK, ONE, 'walk', 60).save, TWO, 'yes')).toThrow('Tonight’s evening is spent.')
  })
})

describe('Tonight\'s rule', () => {
  it('opens with a free slot and someone to spend it; otherwise the old rule stands', () => {
    expect(tonightOpens(farm(), PACK)).toBe(false) // nobody at Friendship 3
    const save = withLove(farm(), { level: 3 }, TWO)
    expect(eveningUmas(save, PACK)).toEqual([TWO])
    expect(tonightOpens(save, PACK)).toBe(true)
    expect(tonightOpens(inTown(save, TWO), PACK)).toBe(false)
    const spent = spendEvening(save, PACK, TWO, 'market', 40).save
    expect(tonightOpens(spent, PACK)).toBe(false)
    // A festival day keeps it open for festival night.
    const festival = spendEvening(withLove(farm(19), { level: 3 }, TWO), PACK, TWO, 'walk', 40).save
    expect(tonightOpens(festival, PACK)).toBe(true)
  })
})

describe('the night and the save', () => {
  it('draws the morning\'s invitation at step 9 into today and §4, after step 7 cleared yesterday\'s', () => {
    const eve = { ...housed(friends(farm(4)), [ONE, TWO, THREE]), today: { ...farm().today, invites: [{ id: TWO, kind: 'walk' as const, answer: 'yes' as const }] } }
    const spent = spendEvening(eve, PACK, TWO, 'walk', 90).save
    const morning = runNight(spent, context())
    expect(morning.calendar.day).toBe(5)
    expect(morning.today.evenings).toEqual([])
    expect(morning.today.invites).toHaveLength(1)
    const invite = morning.today.invites[0]!
    expect(invite.answer).toBeNull()
    expect(morning.summary?.hearts).toContainEqual({ kind: 'invite', id: invite.id, evening: invite.kind })
    expect(morning).toEqual(runNight(spent, context()))
    // Without the pack, none.
    expect(runNight(spent, { ...context(), story: undefined }).today.invites).toEqual([])
    expect(parseSaveV6(json(morning))).toEqual(morning)
  })

  it('parses evenings within the day\'s slots and invitations for a date game, and refuses the rest', () => {
    const save = withLove(farm(19), { level: 3 }, TWO)
    const ok = spendEvening(spendEvening(save, PACK, TWO, 'walk', 50).save, PACK, TWO, 'festival', 50).save
    expect(parseSaveV6(json(ok))).toEqual(ok)
    const bad = (today: Partial<SaveV4['today']>, day = 19) => () => parseSaveV6(json({ ...save, calendar: { day }, today: { ...save.today, ...today } }))
    expect(bad({ evenings: [{ with: TWO, kind: 'walk' }, { with: ONE, kind: 'fishing' }] })).toThrow('at most 1 evening')
    // Festival night once a day at most: the story may move or add festivals, so the save reads it on any day.
    expect(parseSaveV6(json({ ...save, calendar: { day: 20 }, today: { ...save.today, evenings: [{ with: TWO, kind: 'festival' }] } })).today.evenings).toHaveLength(1)
    expect(bad({ evenings: [{ with: TWO, kind: 'festival' }, { with: ONE, kind: 'festival' }] })).toThrow('festival night once a day at most')
    expect(bad({ evenings: [{ with: TWO, kind: 'tea' as never }] })).toThrow()
    expect(bad({ invites: [{ id: TWO, kind: 'festival' as never, answer: null }] })).toThrow('expected a date game')
    expect(bad({ invites: [{ id: TWO, kind: 'walk', answer: null }, { id: ONE, kind: 'walk', answer: null }] })).toThrow()
    expect(bad({ invites: [{ id: TWO, kind: 'walk', answer: 'maybe' as never }] })).toThrow()
    const two = married(farm(12), 10)
    expect(parseSaveV6(json({ ...two, today: { ...two.today, evenings: [{ with: ONE, kind: 'walk' }, { with: TWO, kind: 'walk' }], invites: [{ id: ONE, kind: 'walk', answer: 'yes' }, { id: TWO, kind: 'walk', answer: null }] } })).today.invites).toHaveLength(2)
    const summary = { day: 19, bin: [], work: [], ranks: [], hearts: [{ kind: 'invite', id: TWO, evening: 'festival' }], news: [], nudges: [] }
    expect(() => parseSaveV6(json({ ...save, summary }))).toThrow('expected a date game')
    expect(parseSaveV6(json({ ...save, summary: { ...summary, hearts: [{ kind: 'invite', id: TWO, evening: 'walk' }] } })).summary?.hearts).toEqual([{ kind: 'invite', id: TWO, evening: 'walk' }])
  })

  it('seeds each evening\'s play by the day, her and the kind', () => {
    expect(eveningSeed('u1', 3, ONE, 'walk')(0)).toBe(eveningSeed('u1', 3, ONE, 'walk')(0))
    expect(eveningSeed('u1', 3, ONE, 'walk')(0)).not.toBe(eveningSeed('u1', 4, ONE, 'walk')(0))
    expect(eveningSeed('u1', 3, ONE, 'walk')(0)).not.toBe(eveningSeed('u1', 3, ONE, 'fishing')(0))
  })
})
