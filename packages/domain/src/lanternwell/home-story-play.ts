import { DAYS_PER_YEAR } from '../farm/calendar'
import { regionalActionsLeft, regionalPhaseKey } from '../region/turn'
import type { LanternwellEdition } from './campaign'
import { homeBirthday, homeScheduledPlace } from './home-schedule'
import { activeQuarter, COURTSHIP_UNAVAILABLE, EMPTY_BOND, homeVisitBond, takeHomeLot, visitHome, type LanternwellHome } from './home'
import { homeDateScenes, homeHouseholdScenes, HOME_NIGHT_KINDS, homeSceneTree, homeStoryScenes, LANTERNWELL_OPENING_ACTOR, type HomeScene } from './home-story'
import { completeHomeDate, dailyDateWindowReason, dateKey, homeDateScript, homeDateSlotConflict, selectedDateKey, settleHomeSocial, talkSpark, type DateBooking } from './social'

type Event = 'opening' | 'decision' | 'first' | 'visit' | 'courtship' | 'invite' | 'gathering' | 'invitation' | 'stay' | 'decline' | 'followup' | 'memory' | 'household-night' | 'household-morning' | 'proposal' | 'wedding' | 'moving-in' | 'personal-ending'
interface HomeStoryOption { event: Event; scene: HomeScene; day?: number; label?: string; root?: string; booking?: string }
export interface HomeStoryReceipt { key: string; actor: string; scene: string; event: Event; day?: number; root?: string; booking?: string }
export interface HomeStoryRun extends HomeStoryReceipt { line: number; meal?: true; courtDeclined?: true }

export type HomeStoryCommand =
  | { kind: 'start-home-story'; actor: string; scene: string; place?: string; phase: string; day?: number; meal?: string; booking?: string; calendar?: 1; atVenue?: true }
  | { kind: 'choose-home-date'; actor: string; route?: string; place: string; scene: string; phase: string; instance: number; visuals?: string; calendar?: 2 }
  | { kind: 'next-home-story'; key: string; line: number }
  | { kind: 'answer-home-story'; key: string; line: number; answer: string }

export const isHomeDateScene = (run: HomeStoryReceipt | undefined) =>
  run?.event === 'invitation' || run?.event === 'stay' || run?.event === 'decline'

const venueEvents: readonly Event[] = ['first', 'courtship', 'invite', 'memory', 'proposal', 'wedding', 'moving-in', 'personal-ending']
export const homeStoryNeedsVenue = (event: Event) => venueEvents.includes(event)

function courtshipCompleted(scene: HomeScene, completed: ReadonlySet<string>): boolean {
  if (scene.choices) return scene.choices.some(choice =>
    choice.grantsCourtship !== false && courtshipCompleted(choice.scene, completed))
  return scene.next ? courtshipCompleted(scene.next, completed) : completed.has(scene.id)
}

export const storyFor = (edition: LanternwellEdition, actor: string) =>
  edition.campaign?.homeStories?.find(row => row.actor === actor)

export function homeDateStoryFor(edition: LanternwellEdition, booking: DateBooking | undefined) {
  if (!booking) return undefined
  return booking.route === undefined ? storyFor(edition, booking.actor)?.date :
    homeDateScript(edition, booking.actor, booking.route)?.story
}

export function selectedHomeDateReason(edition: LanternwellEdition, home: LanternwellHome, actor: string, route?: string, canon = false, daily = false) {
  const person = edition.people.find(row => row.id === actor)
  const script = homeDateScript(edition, actor, route)
  if (!person?.romance) return COURTSHIP_UNAVAILABLE
  if (!script || !homeDateStoryFor(edition, { actor, route, place: script.place, day: home.turn.day })) {
    return 'This date awaits an authored route.'
  }
  if (home.activeDate || home.activeStory) return 'Finish the open Home scene first.'
  if ((home.bonds[actor]?.romance ?? 0) < script.minRomance) return 'Build the relationship to open this date.'
  if (!regionalActionsLeft(home.turn)) return 'No Home actions left in this phase.'
  if (daily) {
    if (!canon) return 'This route has no daily window.'
    const window = dailyDateWindowReason(edition, home, script)
    if (window) return window
    if (home.bonds[actor]?.visited === regionalPhaseKey(home.turn)) return 'You already met this phase.'
  }
  if (canon) return homeDateSlotConflict(home, actor, home.turn.day, true, daily)
}

export function homeStoryBooking(entry: Pick<HomeStoryReceipt, 'actor' | 'day' | 'booking'>) {
  return entry.booking ?? (entry.day === undefined ? undefined : dateKey(entry.actor, entry.day))
}

export function homeSceneFor(edition: LanternwellEdition, actor: string, id: string) {
  if (actor === LANTERNWELL_OPENING_ACTOR) return edition.campaign?.opening?.find(scene => scene.id === id)
  const story = storyFor(edition, actor)
  const residentScene = story && homeStoryScenes(story).find(scene => scene.id === id)
  if (residentScene) return residentScene
  const household = edition.campaign?.households?.find(row => row.actor === actor)
  const householdScene = household && homeHouseholdScenes(household).find(scene => scene.id === id)
  if (householdScene) return householdScene
  for (const memory of edition.campaign?.memories ?? []) {
    const scene = memory.actor === actor && homeSceneTree(memory.scene).find(scene => scene.id === id)
    if (scene) return scene
  }
  for (const date of edition.campaign?.dates ?? []) {
    if (date.actor !== actor || !date.story) continue
    const scene = homeDateScenes(date.story).find(scene => scene.id === id)
    if (scene) return scene
  }
}

export const isHomeParticipant = (home: LanternwellHome, actor: string) => home.homeParticipants?.includes(actor) === true
const storyReceipts = (home: LanternwellHome, actor: string) => (home.storyLog ?? []).filter(entry => entry.actor === actor)

export const homeIntroductionComplete = (home: LanternwellHome, actor: string) =>
  !!home.storyLog?.some(receipt => receipt.actor === actor && receipt.event === 'first')

/** The canon's native commitment is a completed marriage, not a filled Spark meter. */
export function homeRelationshipTier(home: LanternwellHome, actor: string) {
  const bond = home.bonds[actor] ?? EMPTY_BOND
  if (bond.spouse > 0 && bond.marriedOn !== undefined) return 'True Love'
  if (bond.romance > 0) return 'Dating'
  if (bond.trust >= 3) return 'Trusted'
  if (bond.trust >= 2) return 'Friend'
  if (homeIntroductionComplete(home, actor) || bond.trust > 0) return 'Met'
}

export function personalEndingProgress(edition: LanternwellEdition, home: LanternwellHome, actor: string) {
  const story = storyFor(edition, actor)
  const lifecycle = story?.lifecycle
  if (!lifecycle?.ending) return
  const receipts = storyReceipts(home, actor)
  if (receipts.some(row => row.event === 'personal-ending')) return 'Recorded'
  if (!story?.courtship || !courtshipCompleted(story.courtship,
    new Set(receipts.filter(row => row.event === 'courtship').map(row => row.scene)))) return 'Finish courtship'
  if (!receipts.some(row => row.event === 'wedding' && row.root === lifecycle.wedding?.id)) return 'Complete the vows'
  if (!receipts.some(row => row.event === 'moving-in' && row.root === lifecycle.movingIn?.id)) return 'Complete move-in'
  const s5 = edition.campaign?.memories?.find(row => row.actor === actor && row.track === 'spouse' && row.rank === 5)
  if (home.bonds[actor]?.spouse !== 5 || !s5 || !receipts.some(row => row.event === 'memory' && row.root === s5.scene.id)) {
    return 'Complete the Spouse 5 scene'
  }
  return 'Ready'
}

export function homeStoryOptions(edition: LanternwellEdition, home: LanternwellHome, actor: string,
  canon = false, calendar = canon): HomeStoryOption[] {
  const story = storyFor(edition, actor)
  if (!story || home.activeStory || home.activeDate || !regionalActionsLeft(home.turn)) return []
  const bond = home.bonds[actor] ?? EMPTY_BOND
  const night = home.turn.phase === 'night'
  const person = edition.people.find(row => row.id === actor)
  if (!person || bond.visited === regionalPhaseKey(home.turn) ||
    (night ? !bond.trust : person.quarter !== activeQuarter(edition, home.turn))) return []
  if (canon ? !homeIntroductionComplete(home, actor) : !bond.trust) {
    if (night || canon && homeScheduledPlace(edition, actor, home.turn.day) !== story.first.place) return []
    return [{ event: 'first', scene: story.first }]
  }
  const receipts = storyReceipts(home, actor)
  const visits = receipts.filter(receipt => receipt.event === 'visit').length
  const options: HomeStoryOption[] = [{ event: 'visit', scene: story.visits[visits % story.visits.length]! }]
  if (person.romance && bond.trust >= 3 && !bond.romance && story.courtship) {
    options.push({ event: 'courtship', scene: story.courtship })
  }
  const memories = edition.campaign?.memories?.filter(memory => memory.actor === actor &&
    !receipts.some(entry => entry.event === 'memory' && entry.root === memory.scene.id)) ?? []
  const tracks = [
    { track: 'friendship', rank: bond.trust, label: 'Friendship scene' },
    { track: 'romance', rank: bond.romance, label: 'Romance scene' },
    { track: 'wedding-night', rank: night ? bond.spouse : 0, label: 'Wedding night' },
    { track: 'spouse', rank: night ? bond.spouse : 0, label: 'Married night' },
  ] as const
  for (const { track, rank, label } of tracks) {
    const memory = memories.filter(row => row.track === track && row.rank <= rank).sort((a, b) => a.rank - b.rank)[0]
    if (memory) options.push({ event: 'memory', scene: memory.scene, label })
  }
  const lifecycle = calendar && story.lifecycle
  if (lifecycle) {
    if (lifecycle.proposal && bond.romance >= 5 && !bond.spouse && bond.wedding === undefined) {
      options.push({ event: 'proposal', scene: lifecycle.proposal, root: lifecycle.proposal.id })
    }
    const sawWedding = lifecycle.wedding && receipts.some(row => row.event === 'wedding' && row.root === lifecycle.wedding?.id)
    const due = bond.wedding !== undefined && bond.wedding <= home.turn.day
    const recalledWedding = bond.spouse > 0 && bond.marriedOn !== undefined && !sawWedding
    if (lifecycle.wedding && night && (due || recalledWedding)) {
      options.push({ event: 'wedding', scene: lifecycle.wedding, root: lifecycle.wedding.id,
        ...(recalledWedding && { label: 'Remember the wedding' }) })
    }
    const weddingNight = edition.campaign?.memories?.find(row => row.actor === actor && row.track === 'wedding-night')
    const sawMemory = (id: string) => receipts.some(row => row.event === 'memory' && row.root === id)
    if (lifecycle.movingIn && bond.spouse && !bond.movedIn && (!lifecycle.wedding || sawWedding) &&
      (!weddingNight || sawMemory(weddingNight.scene.id))) {
      options.push({ event: 'moving-in', scene: lifecycle.movingIn, root: lifecycle.movingIn.id })
    }
    if (lifecycle.ending && personalEndingProgress(edition, home, actor) === 'Ready') {
      options.push({ event: 'personal-ending', scene: lifecycle.ending, root: lifecycle.ending.id })
    }
  }
  const household = edition.campaign?.households?.find(row => row.actor === actor)
  const invite = household?.invite ?? story.participation?.invite
  if (bond.trust >= 3) {
    if (invite && !isHomeParticipant(home, actor)) options.push({ event: 'invite', scene: invite })
    if (story.participation && night && isHomeParticipant(home, actor)) options.push({ event: 'gathering', scene: story.participation.gathering })
  }
  const followupDue = (day: number) => calendar ? !night && day + 1 === home.turn.day : day < home.turn.day
  if (household && bond.spouse) {
    const settled = new Set(receipts.map(row => row.scene))
    if (night) {
      const labels = { regular: 'Married evening', birthday: 'Birthday evening', anniversary: 'Anniversary evening' }
      const birthday = homeBirthday(edition, actor) === (home.turn.day - 1) % DAYS_PER_YEAR + 1
      const anniversary = bond.marriedOn !== undefined && home.turn.day > bond.marriedOn &&
        (home.turn.day - bond.marriedOn) % DAYS_PER_YEAR === 0
      for (const kind of HOME_NIGHT_KINDS) {
        if (calendar && ((kind === 'birthday' && !birthday) ||
          (kind === 'anniversary' && !anniversary))) continue
        const visit = household.nights.find(row => row.kind === kind && !settled.has(row.night.id))
        if (visit) options.push({ event: 'household-night', scene: visit.night, day: home.turn.day, label: labels[kind], root: visit.night.id })
      }
    } else {
      const previous = receipts.find(row => row.event === 'household-night' && row.day !== undefined && followupDue(row.day) &&
        household.nights.some(visit => visit.night.id === row.scene && !settled.has(visit.morning.id)))
      const visit = household.nights.find(row => row.night.id === previous?.scene)
      if (visit) options.push({ event: 'household-morning', scene: visit.morning, day: previous?.day, root: visit.night.id })
    }
  }
  for (const receipt of receipts) {
    if (receipt.day === undefined || !followupDue(receipt.day) || (receipt.event !== 'stay' && receipt.event !== 'decline') ||
      receipts.some(used => used.event === 'followup' && used.day === receipt.day && homeStoryBooking(used) === homeStoryBooking(receipt))) continue
    const date = homeDateStoryFor(edition, home.dates?.[homeStoryBooking(receipt)!])
    if (!date?.nextDay) continue
    options.push({ event: 'followup', scene: date.nextDay[receipt.event], day: receipt.day, booking: receipt.booking })
    break
  }
  return options
}

function start(edition: LanternwellEdition, home: LanternwellHome,
  command: Extract<HomeStoryCommand, { kind: 'start-home-story' }>, canon: boolean): LanternwellHome {
  const { actor, scene, phase, day, meal } = command
  // Older journals record early booking settlement and permissive Home visits. Replaying an
  // unmarked command must keep those outcomes and keys, even on a compatible successor book.
  if ((command.calendar !== undefined && command.calendar !== 1) || (command.atVenue !== undefined && command.atVenue !== true)) {
    throw new Error('Unknown Home calendar rules.')
  }
  const calendar = command.calendar === 1
  if (home.activeStory || home.activeDate) throw new Error('Finish the open Home scene first.')
  const booking = day === undefined ? undefined : home.dates?.[dateKey(actor, day)]
  const invitation = homeDateStoryFor(edition, booking)?.invitation
  const key = phase + '/' + scene
  if (actor === LANTERNWELL_OPENING_ACTOR) {
    const opening = edition.campaign?.opening?.[0]
    if (!opening || opening.id !== scene || day !== undefined || meal !== undefined ||
        phase !== regionalPhaseKey(home.turn) || home.storyLog?.some(row => row.event === 'opening')) {
      throw new Error('This Home opening is unavailable.')
    }
    return { ...home, activeStory: { actor, key, scene, event: 'opening', line: 0 } }
  }
  if (day !== undefined && invitation?.id === scene && !meal) {
    const booked = settleHomeSocial(edition, home, { kind: 'start-date', actor, day, phase })
    return { ...booked, activeStory: { actor, key, scene, day, event: 'invitation', line: 0,
      ...(calendar && { booking: dateKey(actor, day) }) } }
  }
  const earlierInvite = storyFor(edition, actor)?.participation?.invite.id
  const option = homeStoryOptions(edition, home, actor, canon, calendar).find(row => row.day === day && row.booking === command.booking &&
    (row.scene.id === scene || (row.event === 'invite' && earlierInvite === scene)))
  const canShare = option?.event === 'visit' || option?.event === 'gathering' || option?.event === 'memory'
  if (!option || (meal !== undefined && !canShare)) throw new Error('This Home scene is unavailable now.')
  if (command.atVenue && homeStoryNeedsVenue(option.event) && command.place !== option.scene.place) {
    throw new Error('Open this scene at its Home venue.')
  }
  const result = visitHome(edition, home, phase, actor, option.event === 'courtship' ? 'court' : 'talk')
  const paid = meal ? takeHomeLot(result, meal, 'ration') : result
  const previous = home.bonds[actor]
  const bonds = previous ? { ...home.bonds, [actor]: { ...previous, visited: phase } } : home.bonds
  return { ...paid, bonds,
    activeStory: { key, actor, scene, event: option.event, day, line: 0, ...(meal && { meal: true }),
      ...(option.booking && { booking: option.booking }),
      ...((option.root || option.event === 'memory') && { root: option.root ?? scene }) } }
}

function receipt(run: HomeStoryRun): HomeStoryReceipt {
  return { key: run.key, actor: run.actor, scene: run.scene, event: run.event, ...(run.day !== undefined && { day: run.day }),
    ...(run.root && { root: run.root }), ...(run.booking && { booking: run.booking }) }
}

function chooseDate(edition: LanternwellEdition, home: LanternwellHome,
  command: Extract<HomeStoryCommand, { kind: 'choose-home-date' }>, canon: boolean): LanternwellHome {
  const { actor, route, place, scene, phase, instance, visuals } = command
  const daily = command.calendar === 2
  if (visuals !== undefined && !/^(?:base|[a-f0-9]{64})$/.test(visuals)) throw new Error('Invalid date presentation pin.')
  if (!Number.isSafeInteger(instance) || instance < 1) throw new Error('This date request has expired.')
  const key = selectedDateKey(instance)
  const existing = home.dates?.[key]
  const script = homeDateScript(edition, actor, route)
  const day = home.turn.day
  const booking = { actor, ...(route !== undefined && { route }), place, day, instance, phase, ...(visuals !== undefined && { visuals }), ...(daily && { daily: true as const }) }
  const invitation = homeDateStoryFor(edition, booking)?.invitation
  if (place !== script?.place || scene !== invitation?.id || !edition.places.some(row => row.id === place)) {
    throw new Error('This date route or venue is unavailable.')
  }
  if (existing?.actor === actor && existing.route === route && existing.place === place && existing.phase === phase &&
    existing.visuals === visuals && !!existing.daily === daily) return home
  if (instance !== (home.dateSerial ?? 0) + 1 || phase !== regionalPhaseKey(home.turn)) throw new Error('This date request has expired.')
  const reason = selectedHomeDateReason(edition, home, actor, route, canon, daily)
  if (reason) throw new Error(reason)
  return { ...home, dateSerial: instance, activeDate: key, dates: { ...home.dates, [key]: booking },
    activeStory: { actor, key: key + '/' + scene, scene, booking: key, day, event: 'invitation', line: 0 } }
}

const stepKey = (home: LanternwellHome, run: HomeStoryRun, id: string) =>
  (run.booking && home.dates?.[run.booking]?.instance !== undefined ? run.booking : regionalPhaseKey(home.turn)) + '/' + id

export function settleHomeStory(edition: LanternwellEdition, home: LanternwellHome, command: HomeStoryCommand, canon = false): LanternwellHome {
  if (command.kind === 'start-home-story') return start(edition, home, command, canon)
  if (command.kind === 'choose-home-date') return chooseDate(edition, home, command, canon)
  const run = home.activeStory
  const scene = run && homeSceneFor(edition, run.actor, run.scene)
  if (!run || !scene || command.key !== run.key || command.line !== run.line) throw new Error('That Home scene step is unavailable.')
  const atEnd = run.line === scene.lines.length - 1
  if (command.kind === 'answer-home-story') {
    if (atEnd && scene.choices) {
      const choice = scene.choices.find(row => row.id === command.answer)
      if (!choice) throw new Error('That authored Home choice is unavailable.')
      return { ...home, storyLog: [...(home.storyLog ?? []), { ...receipt(run), event: 'decision' }],
        activeStory: { ...run, key: stepKey(home, run, choice.scene.id), scene: choice.scene.id, line: 0,
          ...(run.event === 'courtship' && choice.grantsCourtship === false && { courtDeclined: true }) } }
    }
    const key = homeStoryBooking(run)
    const booking = key === undefined ? undefined : home.dates?.[key]
    const date = homeDateStoryFor(edition, booking)
    if (!atEnd || scene.next || run.event !== 'invitation' || !date || run.day === undefined || home.activeDate !== key ||
      (command.answer !== 'stay' && command.answer !== 'decline')) throw new Error('The date choice is unavailable.')
    const result = run.booking ? home : settleHomeSocial(edition, home, { kind: 'answer-date', actor: run.actor, day: run.day,
      answer: command.answer === 'stay' ? 'accept' : 'decline' })
    const next = date[command.answer].id
    return { ...result, storyLog: [...(home.storyLog ?? []), receipt(run)],
      activeStory: { key: stepKey(home, run, next), actor: run.actor, scene: next,
        line: 0, day: run.day, event: command.answer, ...(run.booking && { booking: run.booking }) } }
  }
  if (!atEnd) return { ...home, activeStory: { ...run, line: run.line + 1 } }
  if (scene.choices) throw new Error('Choose how to continue the Home scene.')
  if (scene.next) return { ...home, storyLog: [...(home.storyLog ?? []), { ...receipt(run), event: 'decision' }],
    activeStory: { ...run, key: stepKey(home, run, scene.next.id), scene: scene.next.id, line: 0 } }
  if (run.event === 'opening') {
    const sequence = edition.campaign?.opening ?? []
    const next = sequence[sequence.findIndex(row => row.id === scene.id) + 1]
    return { ...home, storyLog: [...(home.storyLog ?? []), receipt(run)],
      activeStory: next && { ...run, key: regionalPhaseKey(home.turn) + '/' + next.id, scene: next.id, line: 0 } }
  }
  if (run.event === 'invitation') throw new Error('Choose how to answer the date.')
  if (run.booking && (run.event === 'stay' || run.event === 'decline')) {
    const booking = home.dates?.[run.booking]
    if (!booking) throw new Error('This date checkpoint is missing.')
    return { ...completeHomeDate(home, booking, run.event === 'stay'), activeStory: undefined,
      storyLog: [...(home.storyLog ?? []), receipt(run)] }
  }
  const person = edition.people.find(row => row.id === run.actor)
  if (!person) throw new Error('This resident is unavailable.')
  const current = home.bonds[run.actor] ?? EMPTY_BOND
  if (run.event === 'proposal' || run.event === 'wedding' || run.event === 'moving-in') {
    const bond = run.event === 'moving-in' ? { ...current, movedIn: true as const } :
      run.event === 'wedding' && current.spouse ? current :
      homeVisitBond(person, current, home.turn, regionalPhaseKey(home.turn), run.event === 'proposal' ? 'propose' : 'vows')
    return { ...home, bonds: { ...home.bonds, [run.actor]: bond }, activeStory: undefined,
      storyLog: [...(home.storyLog ?? []), receipt(run)] }
  }
  const talk = run.event === 'first' || run.event === 'visit' || run.event === 'gathering' || run.event === 'memory' || run.event === 'household-night'
  const visit = talk ? 'talk' : run.event === 'courtship' && !run.courtDeclined ? 'court' : undefined
  const bond = visit && homeVisitBond(person, current, home.turn, regionalPhaseKey(home.turn), visit)
  const bonds = bond ? { ...home.bonds, [run.actor]: talk ? { ...bond, spark: talkSpark(current, !!run.meal) } : bond } : home.bonds
  return { ...home, bonds, activeStory: undefined, storyLog: [...(home.storyLog ?? []), receipt(run)],
    ...(run.event === 'invite' && { homeParticipants: [...(home.homeParticipants ?? []), run.actor] }) }
}
