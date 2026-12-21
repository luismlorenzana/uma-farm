import { createHash } from 'node:crypto'
import { readFile, realpath, writeFile, mkdir } from 'node:fs/promises'
import { isAbsolute, relative, resolve, sep } from 'node:path'
import { parseArgs } from 'node:util'
import { fileURLToPath } from 'node:url'
import { parseLanternwellCatalog } from '../../packages/domain/src/lanternwell/catalog.ts'
import { createRehearsal, parseLanternwellEdition } from '../../packages/domain/src/lanternwell/campaign.ts'
import { canonicalLanternwell, lanternwellCommandsFor, lanternwellCompatibility, parseLanternwellBook, parseLanternwellManifest } from '../../packages/domain/src/lanternwell/release.ts'
import { festivalDayOfYear } from '../../packages/domain/src/farm/calendar.ts'
import { LANTERNWELL_PUBLIC_DAYS } from '../../packages/domain/src/lanternwell/home-schedule.ts'
import { homeDateScenes, homeHouseholdScenes, homeSceneTree, homeStoryScenes } from '../../packages/domain/src/lanternwell/home-story.ts'
import { dateScope } from '../../packages/domain/src/lanternwell/social.ts'
import { currentFarmOutfit, isFarmBaseOutfit } from '../../packages/domain/src/story/farm-base-art.ts'
import { OPPOSED_ELEMENT, STYLES } from '../../packages/domain/src/lanternwell/hollow.ts'

const sha = raw => createHash('sha256').update(raw).digest('hex')
const fail = reason => { throw new Error('Cannot compile checked Lanternwell Story: ' + reason) }
const expect = (condition, reason) => { if (!condition) fail(reason) }
const decode = bytes => JSON.parse(bytes.toString('utf8'))
const slug = text => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const pieceAt = (value, pointer) => (pointer ?? '').split('/').filter(Boolean).reduce((value, key) => {
  if (!value) return undefined
  const [group, id] = key.split(':')
  if (id !== undefined) return value[group]?.find?.(row => row.id === id)
  return Object.hasOwn(value, key) ? value[key] : undefined
}, value)
const same = (left, right) => canonicalLanternwell(left) === canonicalLanternwell(right)
const homeText = step => typeof step === 'string' ? step : step.narrate ?? step.thought ?? step.line
const title = event => {
  const words = event.replace(/^date-/, '').replaceAll('-', ' ')
  return words[0].toUpperCase() + words.slice(1)
}
const checkedPath = (root, path) => {
  expect(typeof path === 'string' && !isAbsolute(path) && !path.includes('\\') &&
    path.split('/').every(part => /^[a-zA-Z0-9._-]+$/.test(part) && part !== '.' && part !== '..'), 'invalid input path')
  return resolve(root, path)
}

function sealedClosure(raw, receipt, digest) {
  expect(receipt?.status === 'accepted' && receipt.id === raw.release && receipt.handback?.sourceIndex?.fileSha256 === digest,
    'a sealed source index requires its exact accepted Story receipt')
  expect(Array.isArray(raw.homes) && Array.isArray(raw.campaigns) && raw.totals &&
    raw.homes.length === raw.totals.routes && raw.campaigns.length === raw.totals.campaigns, 'incomplete sealed source index')
  const homes = new Map(raw.homes.map(home => [home.actor, home]))
  const consumer = raw.campaigns.map(campaign => ({
    team: campaign.team,
    lieutenant: campaign.lieutenant.slot,
    residents: campaign.members.map(actor => {
      const home = homes.get(actor)
      expect(home?.team === campaign.team && home.path === 'text/home/' + actor + '.json', 'invalid sealed Home actor ' + actor)
      expect(home.lanternHouseGatesCourtship === false, 'the sealed Home relationship gate changed for ' + actor)
      const dates = home.dates.map(date => {
        const prefix = date.choice + '/choice/'
        const index = branch => {
          expect(branch?.pointer?.startsWith(prefix) && /^[01]$/.test(branch.pointer.slice(prefix.length)),
            'invalid sealed date outcome ' + actor + '/' + date.event)
          return Number(branch.pointer.slice(prefix.length))
        }
        const stay = index(date.stay), goodnight = index(date.goodnight)
        expect(stay !== goodnight && date.actor === actor, 'incomplete sealed date consent')
        const flags = []
        flags[stay] = date.stay.flag
        flags[goodnight] = date.goodnight.flag
        return { event: date.event, venue: date.place, stay, goodnight, flags, outcomePlaces: [date.stay.venue, date.goodnight.venue],
          ...(date.daily !== undefined && { daily: date.daily }) }
      })
      return { actor, home: home.home, arrival: home.visit, confession: home.confession, dates,
        invitation: home.lanternHouse, marriage: home.marriage }
    }),
    chapters: campaign.chapters.map(chapter => ({ chapter: chapter.id, sceneEntry: chapter.entry.place, fights: chapter.fights })),
  }))
  expect(new Set(consumer.flatMap(team => team.residents.map(home => home.actor))).size === homes.size &&
    consumer.flatMap(team => team.residents.flatMap(home => home.dates)).length === raw.totals.dates &&
    consumer.flatMap(team => team.chapters).length === raw.totals.chapters &&
    consumer.flatMap(team => team.chapters.flatMap(chapter => chapter.fights)).length === raw.totals.fights,
  'sealed consumer counts differ from their source index')
  return { ...raw, pins: raw.registerPins, teams: consumer.map(team => team.team), consumer }
}

function homeOnlyClosure(raw, heroines, receipt, digest) {
  expect(raw.schemaVersion === 1 && Array.isArray(raw.consumers) && raw.consumers.length &&
    raw.scopedPieces?.length === raw.consumers.length && raw.counts?.reviewPieces === raw.consumers.length,
    'incomplete scoped Home source index')
  if (receipt) {
    expect(receipt.status === 'accepted' && (receipt.handback?.sourceIndex?.sha256 ?? receipt.handback?.sourceIndex?.fileSha256) === digest &&
      receipt.handback.pieceCount === raw.scopedPieces.length && same(receipt.pins?.ranker, raw.ranker) &&
      receipt.handback.gate?.fileSha256 === raw.gate.fileSha256, 'scoped Home source requires its exact accepted Story receipt')
  }
  const pieces = new Map(raw.scopedPieces.map(row => [row.path, row]))
  const byTeam = new Map()
  for (const resident of raw.consumers) {
    const team = heroines.find(row => row.key === resident.actor)?.team
    const path = 'text/home/' + resident.actor + '.json'
    const piece = pieces.get(path)
    expect(Number.isSafeInteger(team) && piece?.pointer === '' && resident.source?.path === path &&
      piece.fileSha256 === resident.source.fileSha256 && piece.sha256 === resident.source.pieceSha256,
      'invalid scoped Home source at ' + resident.actor)
    pieces.delete(path)
    if (!byTeam.has(team)) byTeam.set(team, { team, residents: [], chapters: [] })
    byTeam.get(team).residents.push(resident)
  }
  expect(pieces.size === 0, 'unmapped scoped Home pieces')
  return { teams: [...byTeam.keys()], consumer: [...byTeam.values()], gate: raw.gate, pins: raw.registerPins,
    pieces: raw.scopedPieces, ranker: raw.ranker, totals: { marriedNights: raw.counts.authoredMarriedMornings } }
}

export async function verifyInputs(sourceRoot, closureBytes, receiptBytes) {
  const root = await realpath(sourceRoot)
  const raw = decode(closureBytes)
  const receipt = receiptBytes && decode(receiptBytes)
  const homeOnly = raw.kind === 'Lanternwell scoped Home review handback'
  const sealed = !homeOnly && raw.status !== 'checked-story-closure'
  const files = new Map()
  const read = async key => {
    const path = await realpath(checkedPath(root, key))
    const within = relative(root, path)
    expect(within !== '..' && !within.startsWith('..' + sep) && !isAbsolute(within), 'source path escaped its book')
    const bytes = files.get(key) ?? await readFile(path)
    files.set(key, bytes)
    return bytes
  }
  const pins = await Promise.all(Object.entries(homeOnly || sealed ? raw.registerPins : raw.pins).map(async ([key, digest]) => {
    expect(sha(await read(key)) === digest, 'changed register ' + key)
    return digest
  }))
  const heroines = decode(await read('registers/heroines.json')).heroines
  const closure = homeOnly ? homeOnlyClosure(raw, heroines, receipt, sha(closureBytes)) :
    sealed ? sealedClosure(raw, receipt, sha(closureBytes)) : raw
  expect(Array.isArray(closure.consumer) && closure.consumer.length &&
    same(closure.teams, closure.consumer.map(team => team.team)), 'expected a checked team dependency closure')
  if (sealed) {
    expect(receipt.handback.pieceCount === closure.pieces.length && same(receipt.pins?.ranker, closure.ranker),
      'sealed Story receipt counts or Ranker pin changed')
    for (const binding of [receipt.handback.sourceIndex, receipt.handback.standardArt, receipt.handback.plan, receipt.handback.gate]) {
      expect(sha(await read(binding.path)) === binding.fileSha256, 'sealed handoff changed at ' + binding.path)
    }
    for (const active of closure.active) expect(sha(await read(active.path)) === active.fileSha256,
      'the sealed predecessor approval changed ' + active.id)
  }
  const gate = await read(closure.gate.path)
  expect(sha(gate) === closure.gate.fileSha256 && gate.toString('utf8').trimEnd().split(/\r?\n/).at(-1).trim() === closure.gate.lastLine &&
    closure.gate.lastLine.startsWith('RELEASE PASS ('), 'the scoped release gate changed')
  const pieces = new Map()
  for (const piece of closure.pieces) {
    const bytes = await read(piece.path)
    const pointer = piece.pointer ?? ''
    const identity = piece.path + '#' + pointer
    const datum = pieceAt(decode(bytes), pointer)
    const digest = sha(JSON.stringify(datum) ?? '')
    expect(datum !== undefined && !pieces.has(identity), 'missing or duplicate checked piece ' + piece.id)
    expect(piece.fileSha256 ? sha(bytes) === piece.fileSha256 : digest === piece.pieceSha256, 'changed checked piece ' + piece.id)
    if (homeOnly) expect(digest === piece.sha256, 'changed scoped Home digest ' + piece.id)
    pieces.set(identity, { datum, digest, id: piece.id })
  }
  if (receipt) {
    expect(receipt.status === 'accepted' && Array.isArray(receipt.pieces) && receipt.pieces.length === pieces.size,
      'candidate requires the exact accepted scoped Story receipt')
    const locked = new Set()
    for (const piece of receipt.pieces) {
      const identity = piece.path + '#' + (piece.pointer ?? '')
      expect(pieces.get(identity)?.digest === piece.sha256 && !locked.has(identity), 'accepted receipt does not cover ' + piece.id)
      locked.add(identity)
    }
    for (const [key, digest] of Object.entries(receipt.pins?.bookFiles ?? {})) {
      expect(sha(await read(key)) === digest, 'accepted receipt has a different register ' + key)
    }
  }
  if (homeOnly) {
    for (const path of ['text/world/opening.json', 'text/world/world.json']) {
      const lock = raw.compilerSupport?.find(row => row.path === path && row.pointer === '')
      const bytes = await read(path)
      const datum = decode(bytes)
      const digest = sha(JSON.stringify(datum))
      expect(lock?.fileSha256 === sha(bytes) && lock.pieceSha256 === digest, 'invalid inherited Home context ' + path)
      pieces.set(path + '#', { datum, digest })
    }
  }
  const source = (path, pointer = '') => pieces.get(path + '#' + pointer)?.datum ?? fail('missing scoped source ' + path + pointer)
  return { closure, source, evidence: { closure: sha(closureBytes), pieces: closure.pieces.length, pins: pins.length,
    gate: closure.gate.fileSha256, ranker: closure.ranker, storyReceipt: receiptBytes && sha(receiptBytes),
    ...(homeOnly && { homeOnly }),
    ...(sealed && { sealedRelease: raw.release, declaredSourceTotals: raw.totals,
      artConsumerHandoff: receipt.handback.standardArt.fileSha256 }),
    sourceDigests: [sha(closureBytes), closure.gate.fileSha256, ...pins, ...[...pieces.values()].map(piece => piece.digest),
      ...(receiptBytes ? [sha(receiptBytes)] : [])] },
    heroines,
    enemies: decode(await read('registers/enemies.json')).slots,
    ...(closure.pins['registers/plan.json'] && { chapterPlan: decode(await read('registers/plan.json')).chapters }) }
}

function homeSequence(steps, firstPlace, key, mark, speakerFor) {
  const lines = []
  const speakers = []
  const frame = place => ({ id: key, place, lines, ...(speakerFor && { speakers }) })
  let place = firstPlace
  for (const [index, step] of steps.entries()) {
    const tail = () => steps.slice(index + 1)
    const line = homeText(step)
    if (line) {
      lines.push(line)
      if (speakerFor) speakers.push(speakerFor(step))
      continue
    }
    if (step.place) {
      if (!lines.length || step.place === place) { place = step.place; continue }
      return { ...frame(place), next: homeSequence(tail(), step.place, key + '-next', mark, speakerFor) }
    }
    if (step.play || step.choice) {
      const activity = step.play
      if (activity) {
        lines.push(activity.prompt)
        if (speakerFor) speakers.push(null)
      }
      expect(lines.length && (!activity || (Array.isArray(activity.good) && Array.isArray(activity.miss))), key + ' has an empty choice')
      const options = activity ? [{ answer: 'good', text: 'Complete activity', then: activity.good },
        { answer: 'miss', text: 'Continue without finishing', then: activity.miss }] : step.choice
      return { ...frame(place), choices: options.map((option, i) => {
        const choice = option.answer ?? 'answer-' + (i + 1)
        return { id: choice, label: option.text, scene: homeSequence([...option.then, ...tail()], place, key + '-' + choice, mark, speakerFor),
          ...(mark && option.answer && { grantsCourtship: option.answer === 'yes' }) }
      }) }
    }
    fail(key + ' has an unsupported Home step')
  }
  expect(place && lines.length, key + ' needs a venue and dialogue')
  return frame(place)
}

function makeHome(actor, authored, checked, base, dateScenes, memories, outfits) {
  const events = new Map(authored.events.map(event => [event.id, event]))
  const event = id => events.get(id) ?? fail(actor + ' has no ' + id)
  const sequence = (id, place = checked.home, mark = false) => {
    const raw = event(id)
    const scene = homeSequence(raw.steps, place, actor + '-' + id, mark)
    if (raw.outfit) for (const beat of homeSceneTree(scene)) outfits.set(beat.id, { actor, outfit: raw.outfit })
    return scene
  }
  for (const [prefix, track, count] of [['f', 'friendship', 10], ['r', 'romance', 10], ['s', 'spouse', 5]]) {
    for (let rank = 1; rank <= count; rank++) memories.push({ actor, track, rank, scene: sequence(prefix + rank) })
  }
  memories.push({ actor, track: 'wedding-night', rank: 1, scene: sequence('wedding-night') })
  for (const [dateIndex, date] of checked.dates.entries()) {
    const raw = event(date.event)
    const choiceAt = raw.steps.findLastIndex(step => step.choice !== undefined)
    const decision = raw.steps[choiceAt]?.choice
    const stay = decision?.[date.stay], decline = decision?.[date.goodnight]
    expect(stay && decline && choiceAt === raw.steps.length - 1 && same(decision.map(option => option.flag ?? null), date.flags),
      actor + '/' + date.event + ' consent diverges from its checked mapping')
    const key = actor + '-' + date.event
    const opening = homeSequence(raw.steps.slice(0, choiceAt), date.venue, key + '-invitation')
    expect(opening.place === date.venue, key + ' booked venue changed')
    const scene = { invitation: opening, stay: homeSequence(stay.then, date.venue, key + '-stay'),
      decline: homeSequence(decline.then, date.venue, key + '-decline'), labels: { stay: stay.text, decline: decline.text } }
    if (date.outcomePlaces) expect(same([scene.stay.place, scene.decline.place], date.outcomePlaces), key + ' outcome venue changed')
    const after = authored.bible.dayAfter
    if (after?.stay?.length && after.goodnight?.length) {
      scene.nextDay = {
        stay: homeSequence([after.stay[dateIndex % after.stay.length]], checked.home, key + '-next-stay'),
        decline: homeSequence([after.goodnight[dateIndex % after.goodnight.length]], checked.home, key + '-next-goodnight'),
      }
    }
    if (raw.outfit) for (const beat of homeDateScenes(scene)) outfits.set(beat.id, { actor, outfit: raw.outfit })
    dateScenes.push({ actor, id: date.event, place: date.venue, label: title(date.event), minRomance: 1,
      ...(date.daily !== undefined && { daily: date.daily }),
      invitation: scene.invitation.lines[0], accept: scene.stay.lines[0], decline: scene.decline.lines[0], story: scene })
  }
  if (base) return base
  expect(checked.arrival === '/events:arrival' && checked.confession === '/events:confession', actor + ' moved its opening or confession')
  const lifecycle = {}
  for (const [key, id] of [['proposal', 'proposal'], ['wedding', 'wedding'], ['movingIn', 'moving-in']]) {
    const binding = checked.household?.find(row => row.id === id)
    if (!binding) continue
    expect(binding.pointer === '/events:' + id, actor + ' moved its ' + id + ' source')
    const scene = sequence(id)
    expect(scene.place === binding.place, actor + ' changed its ' + id + ' venue')
    lifecycle[key] = scene
  }
  return { actor, venueScope: 'home', first: sequence('arrival'), courtship: sequence('confession', checked.home, true),
    ...(Object.keys(lifecycle).length && { lifecycle }),
    visits: authored.bible.chats.friend.map((line, i) => ({
      id: actor + '-everyday-visit-' + (i + 1), place: checked.home, lines: [homeText(line)],
    })) }
}

function makeHousehold(authored, checked, outfits) {
  const { actor, home, invitation, marriage } = checked
  expect(invitation === '/events:invited-to-work' && marriage.weddingNight === '/events:wedding-night',
    actor + ' moved a household event')
  const event = pieceAt(authored, invitation)
  expect(Array.isArray(event?.steps), actor + ' has no exact Home invitation')
  const invite = homeSequence(event.steps, home, actor + '-household-invite')
  if (event.outfit) for (const beat of homeSceneTree(invite)) outfits.set(beat.id, { actor, outfit: event.outfit })
  const nights = marriage.marriedNights.map(pointer => {
    const match = /^\/bible\/marriedLife\/(pajamas|birthday|anniversary)\/([1-9][0-9]*)$/.exec(pointer)
    expect(match, actor + ' has an invalid household night source')
    const [, lane, number] = match
    const kind = lane === 'pajamas' ? 'regular' : lane
    const key = actor + '-married-' + kind + '-' + number
    const row = pieceAt(authored, pointer)
    expect(row && [row.sitting, row.bedside, row.farewell, row.morning].every(line => typeof line === 'string' && line.trim()),
      actor + ' is missing a household evening or morning')
    return { kind, number: Number(number), night: { id: key + '-night', place: home, lines: [row.sitting, row.bedside, row.farewell] },
      morning: { id: key + '-morning', place: home, lines: [row.morning] } }
  })
  return { actor, invite, nights }
}

function compileChapter(raw, closure, mechanics, names, locations, heroineElements, enemySlots, pacts) {
  const { chapter } = closure
  const nodes = new Map()
  const allowed = new Set(raw.cast === 'any' ? names.keys() : [...raw.leads, ...raw.cast])
  const scene = (id, next, place, lines) => {
    nodes.set(id, { id, kind: 'scene', place, lines, next })
    return id
  }
  const add = node => { expect(!nodes.has(node.id), chapter + ' repeats a node'); nodes.set(node.id, node); return node.id }
  function lines(step) {
    if (step.bloom) return step.bloom.map(actor => ({ text: names.get(actor) ?? actor, speaker: actor, cue: 'bloom' }))
    if (step.charm) return [{ text: step.charm.good, ...(allowed.has(step.charm.who) && { speaker: step.charm.who }), cue: 'charm' }]
    if (step.name) return [{ text: step.name, cue: 'name' }]
    if (step.narrate || step.thought || step.line) {
      const speaker = step.say
      return [{ text: step.narrate ?? step.thought ?? step.line, ...(speaker &&
        (allowed.has(speaker) ? { speaker } : { speakerLabel: pacts.get(speaker)?.pactName ?? (speaker === 'local' ? 'Local resident' : speaker) })) }]
    }
    return undefined
  }
  function steps(rows, key, place, target) {
    let pending = []
    let next = target
    const flush = i => {
      if (!pending.length) return
      next = scene(key + '-lines-' + i, next, place, pending)
      pending = []
    }
    for (let i = rows.length - 1; i >= 0; i--) {
      const row = rows[i]
      const readable = lines(row)
      if (readable) { pending = [...readable, ...pending]; continue }
      flush(i + 1)
      if (row.choice) {
        const choiceKey = key + '-choice-' + i
        next = add({ id: choiceKey, kind: 'choice', prompt: 'Choose how to proceed', options: row.choice.map((option, j) => ({
          id: option.flag.split(':').at(-1), flag: option.flag, label: option.text, stance: j === 0 ? 'guard' : 'focus',
          next: steps(option.then, choiceKey + '-answer-' + j, place, next),
        })) })
      } else if (row.when) {
        const condition = key + '-condition-' + i
        next = add({ id: condition, kind: 'condition', flag: row.when,
          yes: steps(row.then, condition + '-yes', place, next), no: steps(row.else, condition + '-no', place, next) })
      } else if (row.battle) {
        const battle = row.battle
        const front = key + '-front-' + i
        const won = steps(battle.win, front + '-win', battle.place, next)
        const seats = battle.side.length
        const fighters = battle.side.map((id, j) => ({ id, style: STYLES[j % STYLES.length], element: heroineElements.get(id) }))
        const enemies = battle.foes.map((foe, j) => {
          const locked = enemySlots.get(foe)
          const weak = locked?.weakness ?? fighters[j % seats].element
          return { id: locked ? foe : slug(foe), name: pacts.get(foe)?.pactName ?? foe, hp: seats === 1 ? 6 : locked ? 22 : 8 + seats,
            shield: locked ? 3 : 2, power: locked ? 4 : seats === 1 ? 2 : 3, weak: STYLES[j % STYLES.length],
            ...(weak && { element: locked?.element ?? OPPOSED_ELEMENT[weak] }) }
        })
        const kind = locations.get(battle.place)
        const surface = kind === 'quarter' || kind === 'farms'
        expect(surface || kind === 'hollow', chapter + ' has an unmapped battle arena')
        add({ id: front, kind: 'encounter', place: battle.place, ...(surface && { arena: 'surface' }), seats,
          fighters, enemies, next: won })
        next = add({ id: front + '-camp', kind: 'camp', next: front })
      } else fail(chapter + ' has an unsupported chapter step')
    }
    flush(0)
    return next
  }
  expect(mechanics && raw.scenes[0]?.place === closure.sceneEntry, chapter + ' mapped chapter entry changed')
  const authoredFights = raw.scenes.flatMap(scene => scene.steps.flatMap(row => row.battle ? [{ scene: scene.id, ...row.battle }] : []))
  expect(same(authoredFights.map(({ scene, kind, place, side, foes }) => ({ scene, kind, place, side, foes })),
    closure.fights.map(({ scene, kind, place, side, foes }) => ({ scene, kind, place, side, foes }))), chapter + ' front scope changed')
  let start = add({ id: 'result', kind: 'ending', text: raw.journal })
  const sceneStarts = new Map()
  for (const beat of [...raw.scenes].reverse()) {
    start = steps(beat.steps, beat.id, beat.place, start)
    sceneStarts.set(beat.id, start)
  }
  const opening = raw.heroineOpening && {
    actor: raw.heroineOpening.actor,
    attack: sceneStarts.get(raw.heroineOpening.attack),
    awakening: sceneStarts.get(raw.heroineOpening.awakening),
  }
  if (opening) expect(opening.attack && opening.awakening, chapter + ' names an unknown heroine opening scene')
  return { chapter, entry: mechanics.entry, sceneEntry: closure.sceneEntry, start, nodes: [...nodes.values()],
    ...(opening && { heroineOpening: opening }), ...(raw.threadHome?.line && { homeThread: raw.threadHome.line }) }
}

export function checkedSuccessorRows(existing, incoming, identity, subject) {
  const previous = new Map(existing.map(row => [identity(row), row]))
  for (const row of incoming) {
    const key = identity(row)
    const pinned = previous.get(key)
    if (pinned) expect(same(row, pinned), subject + ' would change the predecessor entry ' + key)
    else previous.set(key, row)
  }
  return [...previous.values()]
}

export function appendCheckedStandardArt(presentation, standard, actorIds, review) {
  expect(presentation?.master, 'predecessor has no normal master Art pin')
  const master = { version: standard.masterVersion, artSha256: standard.artSha256 }
  if (!same(presentation.master, master)) {
    expect(same(standard.previousMaster, presentation.master), 'new master Art evidence needs the exact predecessor pin')
    presentation.master = master
  }
  const addAsset = (id, asset) => {
    expect(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id), 'invalid standard Art asset ID')
    const saved = Object.hasOwn(presentation.assets, id) && presentation.assets[id]
    expect(!saved || same(saved, asset), 'standard Art would change the predecessor asset ' + id)
    if (!saved) presentation.assets[id] = asset
  }
  const missing = []
  const coverage = new Map()
  for (const row of standard.actorCoverage) {
    expect(!coverage.has(row.actor), 'duplicate standard portrait actor ' + row.actor)
    coverage.set(row.actor, row)
  }
  for (const actor of actorIds) {
    const cover = coverage.get(actor)
    if (!(cover?.existingApprovedOn || cover?.derivation === 'literal-neutral') || !cover.bases?.spring) {
      expect(review, 'missing exact approved regular base for ' + actor)
      missing.push(actor)
      continue
    }
    const saved = presentation.portraits.find(row => row.actor === actor)
    const wardrobe = { ...saved?.outfits }
    for (const [slot, { sha256, bytes }] of Object.entries(cover.bases)) {
      expect(isFarmBaseOutfit(slot), 'unrecognized normal portrait outfit ' + actor + '/' + slot)
      if (wardrobe[slot]) continue
      const id = actor + '-' + slot
      addAsset(id, { sha256, bytes })
      wardrobe[slot] = { base: id, expressions: {} }
    }
    if (saved) saved.outfits = wardrobe
    else presentation.portraits.push({ actor, ...wardrobe.spring, outfits: wardrobe })
  }
  const bindings = standard.bindings ?? {}
  for (const [id, { sha256, bytes }] of Object.entries(bindings.assets ?? {})) addAsset(id, { sha256, bytes })
  for (const [field, identify] of [
    ['areaMaps', row => row.area],
    ['places', row => row.place],
    ['scenes', row => row.chapter + '/' + row.node],
    ['dates', row => dateScope({ actor: row.actor, id: row.route }) + '/' + row.beat],
    ['fronts', row => row.chapter + '/' + row.node],
  ]) {
    if (bindings[field]) presentation[field] = checkedSuccessorRows(presentation[field] ?? [], bindings[field], identify, field)
  }
  return missing
}

export function compileCheckedLanternwell(prior, verified, standard, previousSourceDigests, review = false) {
  const { closure, source, heroines, enemies, chapterPlan } = verified
  const campaign = structuredClone(prior.campaign)
  const predecessorChapters = new Set(prior.chapters.map(row => row.id))
  const openingChapters = closure.consumer.flatMap(team => team.chapters)
    .filter(row => !predecessorChapters.has(row.chapter) && source('text/chapters/' + row.chapter + '.json').heroineOpening)
    .map(row => {
      const registered = chapterPlan?.find(chapter => chapter.id === row.chapter)
      expect(registered, 'new heroine opening is missing from the pinned plan: ' + row.chapter)
      return registered
    })
  const catalog = openingChapters.length ? parseLanternwellCatalog({ ...prior, chapters: [...prior.chapters, ...openingChapters] }) : prior
  const inherited = path => expect(previousSourceDigests.includes(sha(JSON.stringify(source(path)))),
    'the predecessor has no matching approved source for ' + path)
  inherited('text/world/opening.json')
  const world = source('text/world/world.json')
  expect(world.calendarDays === 30, 'the authored calendar needs a different month length')
  if (verified.evidence.homeOnly) {
    inherited('text/world/world.json')
    const reserved = [...world.festivals, ...world.days].map(festivalDayOfYear).sort((a, b) => a - b)
    expect(same(reserved, LANTERNWELL_PUBLIC_DAYS), 'the published Home calendar changed its public days')
  }
  const areas = new Map(prior.areas.map(row => [row.id, row.kind]))
  const locations = new Map(prior.places.map(row => [row.id, areas.get(row.area)]))
  const names = new Map(prior.people.map(row => [row.id, row.name]))
  const elements = new Map(heroines.map(row => [row.key, row.element]))
  const enemySlots = new Map(enemies.map(row => [row.id, row]))
  const rehearsal = createRehearsal(catalog)
  const pacts = new Map()
  for (const team of closure.consumer) {
    if (team.chapters.length) pacts.set(team.lieutenant, source('text/foes.json', '/foes/' + team.lieutenant))
  }
  const memories = [...(campaign.memories ?? [])]
  const previousScenes = new Set([
    ...campaign.homeStories.flatMap(homeStoryScenes),
    ...campaign.dates.flatMap(row => row.story ? homeDateScenes(row.story) : []),
    ...memories.flatMap(row => homeSceneTree(row.scene)),
  ].map(scene => scene.id))
  const previousHomeActors = new Set([
    ...campaign.dates.filter(date => date.id !== undefined).map(date => date.actor),
    ...memories.map(memory => memory.actor),
  ])
  const compiledDates = []
  const compiledMemories = []
  const compiledHouseholds = []
  const compiledSchedules = []
  const outfits = new Map()
  let lifecycleScenes = 0
  let authoredSceneEntries = 0
  let inheritedChapters = 0
  const actorIds = []
  for (const team of closure.consumer) {
    for (const row of team.residents) {
      actorIds.push(row.actor)
      const path = 'text/home/' + row.actor + '.json'
      if (previousHomeActors.has(row.actor)) inherited(path)
      const authored = source(path)
      if (authored.schedule) {
        const stop = ({ at, days, seasons }) => ({ at, ...(days && { days }), ...(seasons && { seasons }) })
        const { home, job, routine } = authored.schedule
        compiledSchedules.push({ actor: row.actor, home, job: stop(job), routine: routine.map(stop) })
      }
      const story = campaign.homeStories.find(story => story.actor === row.actor)
      const projected = makeHome(row.actor, authored, row, story, compiledDates, compiledMemories, outfits)
      if (!story) {
        campaign.homeStories.push(projected)
        lifecycleScenes += Object.keys(projected.lifecycle ?? {}).length
      }
      if (row.marriage) compiledHouseholds.push(makeHousehold(authored, row, outfits))
      if (!campaign.perks.some(perks => perks.actor === row.actor)) campaign.perks.push({ actor: row.actor, lines: authored.bible.perks })
    }
    for (const row of team.chapters) {
      const authored = source('text/chapters/' + row.chapter + '.json')
      authoredSceneEntries += authored.scenes.length
      const projected = compileChapter(authored, row, rehearsal.get(row.chapter), names, locations, elements, enemySlots, pacts)
      const saved = campaign.scripts.find(script => script.chapter === row.chapter)
      if (!saved) campaign.scripts.push(projected)
      else {
        inheritedChapters++
        inherited('text/chapters/' + row.chapter + '.json')
        const compared = script => script.nodes.filter(node => node.kind === 'encounter').map(node => ({ place: node.place, side: node.fighters.map(f => f.id) }))
        expect(same(compared(projected), compared(saved)), row.chapter + ' would change the existing front')
      }
    }
  }
  if (compiledSchedules.length) campaign.homeSchedules = checkedSuccessorRows(campaign.homeSchedules ?? [],
    compiledSchedules, row => row.actor, 'Home schedule')
  const dailyDates = new Map(compiledDates.filter(row => row.daily !== undefined).map(row => [dateScope(row), row.daily]))
  const existingDates = campaign.dates.map(row => {
    const daily = dailyDates.get(dateScope(row))
    return daily !== undefined && row.daily === undefined ? { ...row, daily } : row
  })
  campaign.dates = checkedSuccessorRows(existingDates, compiledDates, dateScope, 'date')
  campaign.memories = checkedSuccessorRows(memories, compiledMemories, row => row.actor + '/' + row.track + '/' + row.rank, 'Home memory')
  if (compiledHouseholds.length) {
    campaign.households = checkedSuccessorRows(campaign.households ?? [], compiledHouseholds, row => row.actor, 'Home household')
    const nights = compiledHouseholds.reduce((count, row) => count + row.nights.length, 0) +
      compiledMemories.filter(row => row.track === 'wedding-night').length
    expect(nights === closure.totals.marriedNights, 'sealed married-night count changed')
  }
  const missingRegularActors = standard ? appendCheckedStandardArt(campaign.presentation, standard, actorIds, review) : []
  if (standard) {
    const presentation = campaign.presentation
    const boundScenes = new Set(presentation.homeScenes?.map(row => row.scene))
    for (const [scene, { actor, outfit }] of outfits) {
      if (boundScenes.has(scene) || previousScenes.has(scene)) continue
      const slots = { work: 'farm-work', wedding: 'wedding',
        ...((verified.evidence.sealedRelease || verified.evidence.homeOnly) && { spring: 'spring', summer: 'summer', autumn: 'fall', winter: 'winter',
          'garden-party': 'garden-party', pajamas: 'pajamas', 'wedding-night': 'wedding' }) }
      const slot = Object.hasOwn(slots, outfit) && slots[outfit]
      const portrait = presentation.portraits.find(row => row.actor === actor)
      if (slot && portrait?.outfits?.[slot]) (presentation.homeScenes ??= []).push({ scene, outfit: slot })
    }
  }
  const edition = parseLanternwellEdition({ ...catalog, campaign })
  const compatibility = lanternwellCompatibility(prior, edition)
  expect(compatibility.kind === 'compatible', 'successor changes its predecessor: ' + (compatibility.reason ?? 'unknown reason'))
  const { scripts, dates, homeStories } = edition.campaign
  const fronts = scripts.flatMap(script => script.nodes.filter(node => node.kind === 'encounter'))
  const evidence = { ...verified.evidence, teams: closure.teams, actors: actorIds.length,
    homeRoutes: homeStories.length, memories: edition.campaign.memories.length, namedDates: dates.filter(date => date.id).length,
    chapters: scripts.length, authoredSceneEntries, fronts: fronts.length, surfaceArenas: fronts.filter(node => node.arena === 'surface').length,
    conditions: scripts.flatMap(script => script.nodes).filter(node => node.kind === 'condition').length,
    inheritedChapters, inheritedHomeActors: actorIds.filter(actor => previousHomeActors.has(actor)).length,
    ...(compiledHouseholds.length && { householdInvites: compiledHouseholds.length, marriedNights: closure.totals.marriedNights }),
    ...(lifecycleScenes > 0 && { lifecycleScenes }),
    commands: lanternwellCommandsFor(edition), compatibility,
    standardAssets: Object.keys(edition.campaign.presentation?.assets ?? {}).length, missingRegularActors }
  return { edition, evidence }
}


export function compilePinnedLanternwellEndings(prior, sources) {
  expect(prior.source === 'accepted' && prior.campaign?.presentation, 'personal endings need an accepted predecessor')
  const campaign = structuredClone(prior.campaign)
  const cast = new Set()
  const people = new Set(prior.people.map(row => row.id))
  const speakerFor = step => {
    if (!step.say) return null
    if (people.has(step.say)) return { actor: step.say, ...(step.emote && { expression: step.emote }) }
    expect(step.speakerLabel, 'an authored personal scene needs a registered speaker or a text name')
    return { label: step.speakerLabel }
  }
  const wardrobe = new Map(campaign.presentation.portraits.map(row => [row.actor, row.outfits]))
  let wardrobeBeats = 0
  for (const { actor, home, ending, venue } of sources) {
    expect(!cast.has(actor), 'duplicate personal ending for ' + actor)
    cast.add(actor)
    const story = campaign.homeStories.find(row => row.actor === actor)
    expect(story?.courtship && !story.lifecycle?.ending, 'no eligible pinned Home route for ' + actor)
    expect(ending.id === 'personal-ending' && ending.steps[0]?.place === venue, 'ending venue differs for ' + actor)
    const project = (event, speakers) => homeSequence(event.steps, home.schedule.home, actor + '-' + event.id, false, speakers)
    const event = id => home.events.find(row => row.id === id) ?? fail(actor + ' has no accepted ' + id)
    for (const [source, track, rank] of [['wedding-night', 'wedding-night', 1], ['s5', 'spouse', 5]]) {
      const pinned = campaign.memories.find(row => row.actor === actor && row.track === track && row.rank === rank)
      expect(pinned && same(pinned.scene, project(event(source))), actor + ' differs from its pinned ' + source + ' memory')
    }
    const scenes = { ...story.lifecycle }
    for (const [key, raw] of [['proposal', event('proposal')], ['wedding', event('wedding')], ['movingIn', event('moving-in')], ['ending', ending]]) {
      const scene = project(raw, speakerFor)
      expect(!Object.hasOwn(scenes, key) || same(scenes[key], scene), actor + ' would change its prior ' + key + ' scene')
      scenes[key] = scene
      const outfit = currentFarmOutfit(raw.outfit === 'work' ? 'farm-work' : raw.outfit === 'autumn' ? 'fall' : raw.outfit)
      if (!outfit || !wardrobe.get(actor)?.[outfit]) continue
      for (const beat of homeSceneTree(scene)) {
        if (campaign.presentation.homeScenes?.some(row => row.scene === beat.id)) continue
        (campaign.presentation.homeScenes ??= []).push({ scene: beat.id, outfit })
        wardrobeBeats++
      }
    }
    expect(scenes.ending.choices?.length === 2, actor + ' personal ending needs both authored choices')
    story.lifecycle = scenes
  }
  expect(cast.size > 0, 'missing scoped personal endings')
  const edition = parseLanternwellEdition({ ...prior, campaign })
  const compatibility = lanternwellCompatibility(prior, edition)
  expect(compatibility.kind === 'compatible', 'personal endings change the predecessor: ' + compatibility.reason)
  return { edition, evidence: { actors: cast.size, wardrobeBeats, commands: lanternwellCommandsFor(edition), compatibility } }
}


export async function verifyPersonalEndingInputs(sourceRoot, indexBytes, receiptBytes) {
  const root = await realpath(sourceRoot)
  const index = decode(indexBytes)
  const receipt = receiptBytes && decode(receiptBytes)
  expect(index.schemaVersion === 1 && index.homes?.length && index.homes.length === index.counts?.newPersonalEndingCandidates,
    'incomplete personal-ending index')
  if (receipt) {
    expect(receipt.schemaVersion === 1 && receipt.kind === 'nb2-slice-receipt' && receipt.status === 'accepted' &&
      typeof receipt.reviewer === 'string' && receipt.reviewer.trim() && Number.isFinite(Date.parse(receipt.issued)) &&
      same(receipt.pins?.ranker, index.ranker) && receipt.handback?.pieceCount === index.homes.length &&
      (receipt.handback.sourceIndex?.sha256 ?? receipt.handback.sourceIndex?.fileSha256) === sha(indexBytes),
      'personal endings require their exact issued Story receipt')
    expect(receipt.pieces?.length === index.homes.length, 'personal-ending receipt does not match the scoped pieces')
  }
  const digests = [sha(indexBytes), ...(receiptBytes ? [sha(receiptBytes)] : [])]
  const read = async (key, digest) => {
    const path = await realpath(checkedPath(root, key))
    const within = relative(root, path)
    expect(within !== '..' && !within.startsWith('..' + sep) && !isAbsolute(within), 'personal-ending source escaped the book')
    const bytes = await readFile(path)
    if (digest) expect(sha(bytes) === digest, 'personal-ending source changed at ' + key)
    digests.push(sha(bytes))
    return decode(bytes)
  }
  expect(index.registers?.length === 7 && index.acceptedSources?.length, 'missing personal-ending predecessor pins')
  for (const row of index.registers) await read(row.path, row.sha256)
  const predecessors = new Map()
  for (const row of index.acceptedSources) {
    const current = await read(row.path)
    expect(current.id === row.id && current.status === 'accepted', 'invalid accepted predecessor ' + row.id)
    const amend = current.metadataAmendment?.original
    if (digests.at(-1) !== row.sha256) {
      expect(amend?.fileSha256 === row.sha256 && current.metadataAmendment.kind === 'UC52 receipt metadata only',
        'personal-ending predecessor receipt changed')
      const original = await read(amend.path, row.sha256)
      expect(same(current.pieces, original.pieces) && Object.entries(original.pins).every(([key, pin]) => same(current.pins[key], pin)),
        'personal-ending predecessor changed more than receipt metadata')
    }
    predecessors.set(row.id, current.pieces)
  }
  const authored = await read(index.candidate.path, index.candidate.sha256)
  const sources = []
  const scope = new Set()
  expect(authored.events?.length === index.homes.length, 'personal-ending candidate has extra or missing events')
  for (const { actor, source, ending } of index.homes) {
    const exact = /^\/events\/([0-9]+)\/event$/.exec(ending.pointer)
    const row = exact && authored.events[Number(exact[1])]
    expect(ending.path === index.candidate.path && row?.actor === actor && !scope.has(ending.pointer) &&
      sha(JSON.stringify(row.event)) === ending.pieceSha256, 'personal-ending piece differs for ' + actor)
    scope.add(ending.pointer)
    if (receipt) expect(receipt.pieces.some(piece => piece.path === ending.path && piece.pointer === ending.pointer &&
      piece.sha256 === ending.pieceSha256), 'accepted Story does not cover the ending for ' + actor)
    const home = await read(source.path, source.sha256)
    const accepted = source.acceptance.flatMap(id => predecessors.get(id) ?? [])
    expect(accepted.some(piece => piece.path === source.path && !piece.pointer && piece.sha256 === sha(JSON.stringify(home))),
      'no accepted Home source for ' + actor)
    sources.push({ actor, home, ending: row.event, venue: ending.place })
  }
  return { sources, ranker: index.ranker, digests }
}

async function main() {
  const { values } = parseArgs({ options: {
    source: { type: 'string' }, checked: { type: 'string' }, receipt: { type: 'string' },
    previous: { type: 'string' }, 'previous-receipt': { type: 'string' }, 'standard-evidence': { type: 'string' }, out: { type: 'string' },
    'review-out': { type: 'string' }, 'home-endings': { type: 'boolean' },
  } })
  expect(values.source && values.checked && values.previous, 'pass --source, --checked and --previous')
  const review = values['review-out']
  expect(!(values.out && review), 'use either candidate output or private review output')
  const destination = values.out ?? review
  expect(!destination || (values.receipt && values['standard-evidence']), 'output requires accepted Story and standard Art evidence')
  const root = await realpath(values.source)
  const previous = await realpath(values.previous)
  const pointer = parseLanternwellManifest(decode(await readFile(resolve(previous, 'release.json'))))
  const bytes = await readFile(resolve(previous, 'book.' + pointer.release + '.json'))
  expect(sha(bytes) === pointer.release && pointer.kind === 'accepted', 'previous release pin changed')
  const prior = parseLanternwellBook(bytes.toString('utf8'), pointer.kind, pointer.commands)
  const previousStory = values['home-endings'] && !destination && !values['previous-receipt'] ? { sourceDigests: [] } :
    decode(await readFile(values['previous-receipt'] ?? resolve(previous, '../story-receipt.json')))
  if (!(values['home-endings'] && !destination && !values['previous-receipt'])) {
    expect(previousStory.status === 'approved' && previousStory.kind === 'lanternwell-story' &&
      previousStory.release === pointer.release && Array.isArray(previousStory.sourceDigests), 'previous Story receipt differs from its book')
  }
  const checked = await readFile(values.checked)
  const receipt = values.receipt && await readFile(values.receipt)
  const standard = values['standard-evidence'] && decode(await readFile(values['standard-evidence']))
  let compiled
  if (values['home-endings']) {
    const verified = await verifyPersonalEndingInputs(root, checked, receipt)
    const { version, artSha256 } = prior.campaign.presentation.master
    if (destination) expect(standard?.masterVersion === version && standard.artSha256 === artSha256,
      'personal endings require the exact predecessor standard Art pin')
    compiled = compilePinnedLanternwellEndings(prior, verified.sources)
    Object.assign(compiled.evidence, { ranker: verified.ranker, storyReceipt: receipt && sha(receipt),
      sourceDigests: [...new Set([...previousStory.sourceDigests, ...verified.digests])] })
  } else {
    const verified = await verifyInputs(root, checked, receipt)
    compiled = compileCheckedLanternwell(prior, verified, standard, previousStory.sourceDigests, !!review)
  }
  const { edition, evidence } = compiled
  const { scripts, dates, homeStories, memories, households, opening } = edition.campaign
  const text = canonicalLanternwell(edition)
  const release = sha(text)
  parseLanternwellBook(text, 'accepted', evidence.commands)
  const report = { ...evidence, previous: pointer.release, profile: pointer.profile, release,
    mode: review ? 'private-review' : values.out ? 'candidate' : 'private-compile' }
  if (destination) {
    const out = resolve(destination)
    expect(out.split(sep).includes('content') || out.split(sep).includes('.cache'), 'write only to an ignored content staging directory')
    await mkdir(out, { recursive: true })
    const directory = await realpath(out)
    expect(directory.split(sep).includes('content') || directory.split(sep).includes('.cache'), 'staging output left ignored content')
    const write = (name, value) => writeFile(resolve(directory, name), JSON.stringify(value, null, 2) + '\n')
    await Promise.all([write('campaign.json', edition.campaign), write('compile-receipt.json', report)])
    if (!review) {
      const story = { version: 1, kind: 'lanternwell-story', status: 'approved', receipt: decode(await readFile(values.receipt)).id,
        release, foundation: 'W131', ranker: evidence.ranker.canon + '/' + evidence.ranker.parties, sourceDigests: evidence.sourceDigests,
        chapters: scripts.map(row => row.chapter), dates: dates.map(dateScope),
        homeScenes: [...homeStories.flatMap(homeStoryScenes), ...dates.flatMap(row => row.story ? homeDateScenes(row.story) : []),
          ...memories.flatMap(row => homeSceneTree(row.scene)), ...(households ?? []).flatMap(homeHouseholdScenes)].map(row => row.id),
        opening: opening.map(row => row.id) }
      await write('story-receipt.json', story)
    }
  }
  process.stdout.write(JSON.stringify({ ...report, sourceDigests: undefined }, null, 2) + '\n')
}

if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error.message); process.exitCode = 1 })
}
