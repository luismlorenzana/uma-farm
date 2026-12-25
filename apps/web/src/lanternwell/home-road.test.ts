import 'fake-indexeddb/auto'
import { expect, it } from 'vitest'
import { activeNode, beginHollow, chapterAccess, dateKey, freeLot, hollowStep, lotId, regionalPhaseKey,
  type LanternwellCommand } from '@farm/domain'
import { adoptProfile, listCheckpoints, prepareProfile, readProfile, restoreCheckpoint, settleProfile,
  StaleLanternwell, type ProfileView } from './profile'
import { fixture, homeRoadEdition } from './release-fixtures'

const offline = async () => { throw new Error('Offline') }

function session(start: ProfileView) {
  let view = start
  const send = async (command: LanternwellCommand) => { view = await settleProfile(view, command) }
  const phase = () => regionalPhaseKey(view.play.home.turn)
  const advance = async () => send({ kind: 'home-advance', phase: phase() })
  return {
    send, phase, advance,
    get view() { return view },
    async reopen() { view = await readProfile(view.ref, offline) },
    async until(day: number, part: 'morning' | 'afternoon' | 'night') {
      for (let count = 0; count < 90; count++) {
        const turn = view.play.home.turn
        if (turn.day === day && turn.phase === part && (part === 'night' || turn.index === 0)) return
        await advance()
      }
      throw new Error('Did not reach the requested Home pass.')
    },
  }
}

it('settles Home dates once and freezes the selected party, Spark, fitting and ration through an offline Road retry', async () => {
  const { choice } = await fixture(homeRoadEdition(), 'accepted', 2)
  const game = session(await prepareProfile('home-road-owner', choice, offline))
  const { send, phase, until, reopen } = game
  const farm = 'plot-0'
  const work = (job: 'gather' | 'plant' | 'smelt' | 'harvest' | 'cook', lot?: string) => send({ kind: 'work', phase: phase(), farm, job, lot })
  const visit = (actor = 'reed', meal?: string) => send({ kind: 'spark-visit', actor, phase: phase(), meal })
  const book = (actor: string, day: number) => send({ kind: 'book-date', actor, day, phase: phase() })
  const startDate = (actor: string, day: number) => send({ kind: 'start-date', actor, day, phase: phase() })
  const answer = (day: number, how: 'accept' | 'decline') => send({ kind: 'answer-date', actor: 'reed', day, answer: how })

  await work('gather')
  await work('plant')
  await until(1, 'afternoon')
  await work('smelt', lotId(farm, 'ore', 1))
  await work('smelt', lotId(farm, 'ore', 2))
  await visit()
  await until(1, 'night')
  await visit()
  await until(2, 'morning')
  await visit()
  await visit('ivy')
  await until(2, 'afternoon')
  await send({ kind: 'visit', actor: 'reed', phase: phase(), visit: 'court' })
  await work('harvest')
  await work('cook', lotId(farm, 'greens', 1))
  const ration = lotId(farm, 'ration', 1)
  const iron = lotId(farm, 'iron', 1)
  await expect(book('fern', 2)).rejects.toThrow('Courtship is unavailable for this resident.')
  await expect(book('ivy', 2)).rejects.toThrow('Build the relationship')
  await expect(book('reed', 9)).rejects.toThrow('next seven nights')
  await book('reed', 2)
  await book('reed', 8)
  await expect(book('reed', 3)).rejects.toThrow('already has a date')
  await until(2, 'night')
  await startDate('reed', 2)
  const opened = game.view
  await reopen()
  expect(game.view.play.home.activeDate).toBe(dateKey('reed', 2))
  expect(game.view.play.home.turn).toEqual(opened.play.home.turn)
  await expect(game.advance()).rejects.toThrow('Finish the open date')
  await answer(2, 'decline')
  expect(game.view.play.home.bonds.reed).toMatchObject({ spark: 30, romance: 1 })
  expect(game.view.play.home.dates?.['reed:2']?.result).toBe('declined')
  await expect(answer(2, 'accept')).rejects.toThrow('unavailable')

  for (let day = 3; day <= 4; day++) {
    await until(day, 'morning')
    await visit('ivy')
  }
  await until(4, 'afternoon')
  await send({ kind: 'visit', actor: 'ivy', phase: phase(), visit: 'court' })
  await visit('reed', ration)
  expect(game.view.play.home.bonds.reed?.spark).toBe(50)
  expect(game.view.play.home.lots[ration]?.quantity).toBe(0)
  await work('cook', lotId(farm, 'greens', 1))
  await until(8, 'morning')
  await book('ivy', 9)
  await until(8, 'night')
  await startDate('reed', 8)
  await reopen()
  await answer(8, 'accept')
  expect(game.view.play.home.bonds.reed).toMatchObject({ spark: 100, romance: 2 })
  expect(game.view.play.home.dates?.['reed:8']?.result).toBe('accepted')
  const beforeRoad = game.view.play.home
  const clock = (view: ProfileView) => ({ turn: view.play.home.turn, dates: view.play.home.dates })
  const sameClock = () => expect(clock(game.view)).toEqual({ turn: beforeRoad.turn, dates: beforeRoad.dates })
  const next = choice.book.edition.chapters[1]!
  expect(chapterAccess(game.view.rules, game.view.play, next)).toBe('Needs chapters')
  await expect(send({ kind: 'open-route', chapter: next.id })).rejects.toThrow('cannot start')
  await send({ kind: 'open-route', chapter: 'first-light', returnTo: '/lanternwell/home/lantern-house/well' })
  await send({ kind: 'finish', node: 'ending' })
  expect(chapterAccess(game.view.rules, game.view.play, next)).toBe('Travel required')
  await send({ kind: 'travel', place: 'station' })
  expect(chapterAccess(game.view.rules, game.view.play, next)).toBe('Ready here')
  const anchor = '/lanternwell/road/marsh/station?district=docks'
  await send({ kind: 'open-route', chapter: next.id, returnTo: anchor })
  await reopen()
  expect(activeNode(game.view.rules, game.view.play.active!)?.id).toBe('choice')
  await send({ kind: 'choose', node: 'choice', option: 'guard' })
  const attempt = { kind: 'enter-front', node: 'camp', fighters: ['reed'],
    fitting: { actor: 'reed', lot: iron, gear: 'blade' }, ration: { lot: ration, grade: 1 },
  } as const
  const deploy: Extract<LanternwellCommand, { kind: 'enter-front' }> = { ...attempt, fighters: ['reed'] }
  await expect(send({ ...deploy, fighters: ['fern'] })).rejects.toThrow('eligible fighters')
  await expect(send({ ...deploy, fitting: { ...attempt.fitting, actor: 'ivy' } })).rejects.toThrow('deployed fighter')
  await expect(send({ ...deploy, fitting: { ...attempt.fitting, lot: lotId(farm, 'iron', 2) } })).rejects.toThrow('exact lot')
  await expect(send({ ...deploy, ration: { lot: ration, grade: 2 } })).rejects.toThrow('specified grade')
  await send({ kind: 'reserve', lot: ration, count: 1 })
  const reserved = game.view
  await expect(send(deploy)).rejects.toThrow('free unit')
  expect(game.view.play).toEqual(reserved.play)
  await send({ kind: 'reserve', lot: ration, count: 0 })
  await send(deploy)
  sameClock()
  const frozen = game.view.play.active!.battle!.input
  expect(frozen.preparation).toEqual({ spark: { reed: 25 }, gear: { reed: ['blade'] }, ration: { lot: ration, grade: 1 },
    fitting: { actor: 'reed', lot: iron, gear: 'blade', grade: 1 } })
  expect(frozen.fighters).toMatchObject([{ id: 'reed', element: 'flame', hp: 16, power: 4, guard: 2 }])
  expect(game.view.play.home.bonds.reed?.spark).toBe(75)
  expect(game.view.play.home.bonds.ivy?.spark).toBe(30)
  expect(freeLot(game.view.play.home.lots[ration]!)).toBe(0)
  expect(freeLot(game.view.play.home.lots[iron]!)).toBe(0)
  expect(game.view.play.fittings).toBe(0)

  const fight = (action: Extract<LanternwellCommand, { kind: 'fight' }>['action']) => send({ kind: 'fight', node: 'front', action })
  await fight({ kind: 'light' })
  const paused = game.view.play.active
  await reopen()
  expect(game.view.pin).toEqual(choice.book.pin)
  expect(game.view.play.active).toEqual(paused)
  for (let i = 0; i < 8 && game.view.play.active?.battle?.state.result === 'active'; i++) {
    await fight({ kind: 'guard', actor: 'reed', target: 'reed' })
  }
  expect(game.view.play.active?.battle?.state.result).toBe('defeat')
  await send({ kind: 'retry', node: 'front' })
  expect(game.view.play.active?.battle?.state).toEqual(beginHollow(frozen))
  expect(game.view.play.home.bonds.reed?.spark).toBe(75)
  sameClock()
  await fight({ kind: 'light' })
  await fight({ kind: 'technique', actor: 'reed', target: 'test-foe' })
  expect(game.view.play.active?.battle?.state.enemies[0]?.dazzled).toBe(true)
  await fight({ kind: 'kindle', actor: 'reed' })
  await fight({ kind: 'technique', actor: 'reed', target: 'test-foe' })
  expect(game.view.play.active?.battle?.state.result).toBe('victory')
  await send({ kind: 'advance-front', node: 'front' })
  const ending = game.view
  const otherTab = await readProfile(ending.ref, offline)
  const results = await Promise.allSettled([settleProfile(ending, { kind: 'finish', node: 'ending' }),
    settleProfile(otherTab, { kind: 'finish', node: 'ending' })])
  expect(results.filter(result => result.status === 'fulfilled')).toHaveLength(1)
  expect(results.find(result => result.status === 'rejected')?.reason).toBeInstanceOf(StaleLanternwell)
  await reopen()
  const chapter = game.view.play.journal['second-light']!
  expect(chapter.entry.returnTo).toBe(anchor)
  expect(game.view.play.road.stop).toBe('station')
  expect(chapter.fronts).toHaveLength(1)
  expect(game.view.play.fittings).toBe(1)
  sameClock()
  const revision = game.view.revision
  const log = chapter.fronts[0]!
  expect(log.actions.reduce(hollowStep, beginHollow(log.input)).result).toBe('victory')
  await reopen()
  expect(game.view.revision).toBe(revision)
})

it('adopts the command extension at idle and restores the v1 checkpoint with its old behavior', async () => {
  const old = (await fixture(homeRoadEdition())).choice
  const current = (await fixture(homeRoadEdition(), 'accepted', 2)).choice
  const game = session(await prepareProfile('lw2-legacy-owner', old, offline))
  await game.send({ kind: 'start', chapter: 'first-light' })
  expect(await adoptProfile(game.view, current)).toMatchObject({ kind: 'busy' })
  await game.send({ kind: 'finish', node: 'ending' })
  await game.send({ kind: 'visit', actor: 'reed', phase: game.phase(), visit: 'talk' })
  await expect(game.send({ kind: 'spark-visit', actor: 'ivy', phase: game.phase() })).rejects.toThrow('current Lanternwell rules')
  const before = game.view
  const adopted = await adoptProfile(before, current)
  expect(adopted).toMatchObject({ kind: 'adopted', view: { pin: { release: before.pin.release, commands: 2 }, play: before.play } })
  const checkpoint = (await listCheckpoints(before.ref.owner))[0]!
  const restored = await restoreCheckpoint(before.ref.owner, checkpoint.id, offline)
  expect(restored.pin).toEqual(before.pin)
  expect(restored.play).toEqual(before.play)
  expect(restored.ref.id).not.toBe(before.ref.id)
})

it('lets a fighter with empty Spark win with her base stats', async () => {
  const { choice } = await fixture(homeRoadEdition(), 'accepted', 2)
  const game = session(await prepareProfile('empty-spark-owner', choice, offline))
  await game.send({ kind: 'open-route', chapter: 'first-light' })
  await game.send({ kind: 'finish', node: 'ending' })
  await game.send({ kind: 'travel', place: 'station' })
  await game.send({ kind: 'open-route', chapter: 'second-light' })
  await game.send({ kind: 'choose', node: 'choice', option: 'focus' })
  await game.send({ kind: 'enter-front', node: 'camp', fighters: ['reed'] })
  expect(game.view.play.active?.battle?.input).toMatchObject({
    fighters: [{ id: 'reed', hp: 14, power: 3, guard: 0 }],
    preparation: { spark: { reed: 0 } },
  })
  await game.send({ kind: 'fight', node: 'front', action: { kind: 'light' } })
  for (let i = 0; i < 7 && game.view.play.active?.battle?.state.result === 'active'; i++) {
    const fight = game.view.play.active.battle.state
    await game.send({ kind: 'fight', node: 'front', action: fight.relay ? { kind: 'kindle', actor: 'reed' } :
      { kind: fight.focus ? 'technique' : 'strike', actor: 'reed', target: 'test-foe' } })
  }
  expect(game.view.play.active?.battle?.state.result).toBe('victory')
})
