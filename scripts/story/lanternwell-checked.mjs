import { createHash } from 'node:crypto'
import { readFile, realpath, writeFile, mkdir } from 'node:fs/promises'
import { isAbsolute, relative, resolve, sep } from 'node:path'
import { parseArgs } from 'node:util'
import { fileURLToPath } from 'node:url'
import { createRehearsal, parseLanternwellEdition } from '../../packages/domain/src/lanternwell/campaign.ts'
import { canonicalLanternwell, lanternwellCommandsFor, lanternwellCompatibility, parseLanternwellBook, parseLanternwellManifest } from '../../packages/domain/src/lanternwell/release.ts'
import { homeDateScenes, homeSceneTree, homeStoryScenes } from '../../packages/domain/src/lanternwell/home-story.ts'
import { dateScope } from '../../packages/domain/src/lanternwell/social.ts'
import { OPPOSED_ELEMENT, STYLES } from '../../packages/domain/src/lanternwell/hollow.ts'

const sha = raw => createHash('sha256').update(raw).digest('hex')
const fail = reason => { throw new Error('Cannot compile checked Lanternwell Story: ' + reason) }
const expect = (condition, reason) => { if (!condition) fail(reason) }
const decode = bytes => JSON.parse(bytes.toString('utf8'))
const slug = text => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const pieceAt = (value, pointer) => (pointer ?? '').split('/').filter(Boolean).reduce((value, key) =>
  value && Object.hasOwn(value, key) ? value[key] : undefined, value)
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

async function verifyInputs(root, closureBytes, receiptBytes) {
  const closure = decode(closureBytes)
  expect(closure.status === 'checked-story-closure' && Array.isArray(closure.consumer) && closure.consumer.length &&
    same(closure.teams, closure.consumer.map(team => team.team)), 'expected a checked team dependency closure')
  const files = new Map()
  const read = async key => {
    const path = await realpath(checkedPath(root, key))
    const within = relative(root, path)
    expect(within !== '..' && !within.startsWith('..' + sep) && !isAbsolute(within), 'source path escaped its book')
    const bytes = files.get(key) ?? await readFile(path)
    files.set(key, bytes)
    return bytes
  }
  const pins = await Promise.all(Object.entries(closure.pins).map(async ([key, digest]) => {
    expect(sha(await read(key)) === digest, 'changed register ' + key)
    return digest
  }))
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
    pieces.set(identity, { datum, digest, id: piece.id })
  }
  if (receiptBytes) {
    const receipt = decode(receiptBytes)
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
  const source = (path, pointer = '') => pieces.get(path + '#' + pointer)?.datum ?? fail('missing scoped source ' + path + pointer)
  return { closure, source, evidence: { closure: sha(closureBytes), pieces: pieces.size, pins: pins.length,
    gate: closure.gate.fileSha256, ranker: closure.ranker, storyReceipt: receiptBytes && sha(receiptBytes),
    sourceDigests: [sha(closureBytes), closure.gate.fileSha256, ...pins, ...[...pieces.values()].map(piece => piece.digest),
      ...(receiptBytes ? [sha(receiptBytes)] : [])] },
    heroines: decode(await read('registers/heroines.json')).heroines,
    enemies: decode(await read('registers/enemies.json')).slots }
}

function homeSequence(steps, firstPlace, key, mark) {
  const lines = []
  let place = firstPlace
  for (const [index, step] of steps.entries()) {
    const tail = () => steps.slice(index + 1)
    const line = homeText(step)
    if (line) { lines.push(line); continue }
    if (step.place) {
      if (!lines.length || step.place === place) { place = step.place; continue }
      return { id: key, place, lines, next: homeSequence(tail(), step.place, key + '-next', mark) }
    }
    if (step.play || step.choice) {
      const activity = step.play
      if (activity) lines.push(activity.prompt)
      expect(lines.length && (!activity || (Array.isArray(activity.good) && Array.isArray(activity.miss))), key + ' has an empty choice')
      const options = activity ? [{ answer: 'good', text: 'Complete activity', then: activity.good },
        { answer: 'miss', text: 'Continue without finishing', then: activity.miss }] : step.choice
      return { id: key, place, lines, choices: options.map((option, i) => {
        const choice = option.answer ?? 'answer-' + (i + 1)
        return { id: choice, label: option.text, scene: homeSequence([...option.then, ...tail()], place, key + '-' + choice, mark),
          ...(mark && option.answer && { grantsCourtship: option.answer === 'yes' }) }
      }) }
    }
    fail(key + ' has an unsupported Home step')
  }
  expect(place && lines.length, key + ' needs a venue and dialogue')
  return { id: key, place, lines }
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
    const after = authored.bible.dayAfter
    if (after?.stay?.length && after.goodnight?.length) {
      scene.nextDay = {
        stay: homeSequence([after.stay[dateIndex % after.stay.length]], checked.home, key + '-next-stay'),
        decline: homeSequence([after.goodnight[dateIndex % after.goodnight.length]], checked.home, key + '-next-goodnight'),
      }
    }
    if (raw.outfit) for (const beat of homeDateScenes(scene)) outfits.set(beat.id, { actor, outfit: raw.outfit })
    dateScenes.push({ actor, id: date.event, place: date.venue, label: title(date.event), minRomance: 1,
      invitation: scene.invitation.lines[0], accept: scene.stay.lines[0], decline: scene.decline.lines[0], story: scene })
  }
  if (base) return base
  expect(checked.arrival === '/events:arrival' && checked.confession === '/events:confession', actor + ' moved its opening or confession')
  return { actor, venueScope: 'home', first: sequence('arrival'), courtship: sequence('confession', checked.home, true),
    visits: authored.bible.chats.friend.map((line, i) => ({
      id: actor + '-everyday-visit-' + (i + 1), place: checked.home, lines: [homeText(line)],
    })) }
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
  for (const beat of [...raw.scenes].reverse()) start = steps(beat.steps, beat.id, beat.place, start)
  return { chapter, entry: mechanics.entry, sceneEntry: closure.sceneEntry, start, nodes: [...nodes.values()],
    ...(raw.threadHome?.line && { homeThread: raw.threadHome.line }) }
}

export function compileCheckedLanternwell(prior, verified, standard, previousSourceDigests) {
  const { closure, source, heroines, enemies } = verified
  const campaign = structuredClone(prior.campaign)
  const inherited = path => expect(previousSourceDigests.includes(sha(JSON.stringify(source(path)))),
    'the predecessor has no matching approved source for ' + path)
  inherited('text/world/opening.json')
  expect(source('text/world/world.json').calendarDays === 30, 'the authored calendar needs a different month length')
  const areas = new Map(prior.areas.map(row => [row.id, row.kind]))
  const locations = new Map(prior.places.map(row => [row.id, areas.get(row.area)]))
  const names = new Map(prior.people.map(row => [row.id, row.name]))
  const elements = new Map(heroines.map(row => [row.key, row.element]))
  const enemySlots = new Map(enemies.map(row => [row.id, row]))
  const rehearsal = createRehearsal(prior)
  const pacts = new Map()
  for (const team of closure.consumer) pacts.set(team.lieutenant, source('text/foes.json', '/foes/' + team.lieutenant))
  const memories = [...(campaign.memories ?? [])]
  const outfits = new Map()
  let authoredSceneEntries = 0
  let inheritedChapters = 0
  const actorIds = []
  for (const team of closure.consumer) {
    for (const row of team.residents) {
      actorIds.push(row.actor)
      const authored = source('text/home/' + row.actor + '.json')
      const story = campaign.homeStories.find(story => story.actor === row.actor)
      const projected = makeHome(row.actor, authored, row, story, campaign.dates, memories, outfits)
      if (!story) campaign.homeStories.push(projected)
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
  campaign.memories = memories
  if (standard) {
    const presentation = campaign.presentation
    expect(presentation?.master?.version === standard.masterVersion && presentation.master.artSha256 === standard.artSha256,
      'normal Art evidence does not match the W133 master')
    for (const actor of actorIds) {
      const cover = standard.actorCoverage.find(row => row.actor === actor)
      expect(cover?.existingApprovedOn && cover?.bases?.spring, 'missing exact approved regular base for ' + actor)
      const saved = presentation.portraits.find(row => row.actor === actor)
      const wardrobe = { ...saved?.outfits }
      for (const [slot, { sha256, bytes }] of Object.entries(cover.bases)) {
        if (wardrobe[slot]) continue
        const id = actor + '-' + slot
        presentation.assets[id] = { sha256, bytes }
        wardrobe[slot] = { base: id, expressions: {} }
      }
      if (saved) saved.outfits = wardrobe
      else presentation.portraits.push({ actor, ...wardrobe.spring, outfits: wardrobe })
    }
    for (const [scene, { actor, outfit }] of outfits) {
      const slot = { work: 'farm-work', wedding: 'wedding' }[outfit]
      const portrait = presentation.portraits.find(row => row.actor === actor)
      if (slot && portrait?.outfits?.[slot]) (presentation.homeScenes ??= []).push({ scene, outfit: slot })
    }
  }
  const edition = parseLanternwellEdition({ ...prior, campaign })
  const compatibility = lanternwellCompatibility(prior, edition)
  expect(compatibility.kind === 'compatible', 'successor changes W133: ' + (compatibility.reason ?? 'unknown reason'))
  const { scripts, dates, homeStories } = edition.campaign
  const fronts = scripts.flatMap(script => script.nodes.filter(node => node.kind === 'encounter'))
  const evidence = { ...verified.evidence, teams: closure.teams, actors: actorIds.length,
    homeRoutes: homeStories.length, memories: memories.length, namedDates: dates.filter(date => date.id).length,
    chapters: scripts.length, authoredSceneEntries, fronts: fronts.length, surfaceArenas: fronts.filter(node => node.arena === 'surface').length,
    conditions: scripts.flatMap(script => script.nodes).filter(node => node.kind === 'condition').length,
    inheritedChapters, commands: lanternwellCommandsFor(edition), compatibility,
    standardAssets: Object.keys(edition.campaign.presentation?.assets ?? {}).length }
  return { edition, evidence }
}

async function main() {
  const { values } = parseArgs({ options: {
    source: { type: 'string' }, checked: { type: 'string' }, receipt: { type: 'string' },
    previous: { type: 'string' }, 'previous-receipt': { type: 'string' }, 'standard-evidence': { type: 'string' }, out: { type: 'string' },
  } })
  expect(values.source && values.checked && values.previous, 'pass --source, --checked and --previous')
  expect(!values.out || (values.receipt && values['standard-evidence']), 'candidate output requires accepted Story and standard Art evidence')
  const root = await realpath(values.source)
  const previous = await realpath(values.previous)
  const pointer = parseLanternwellManifest(decode(await readFile(resolve(previous, 'release.json'))))
  const bytes = await readFile(resolve(previous, 'book.' + pointer.release + '.json'))
  expect(sha(bytes) === pointer.release && pointer.kind === 'accepted', 'previous release pin changed')
  const prior = parseLanternwellBook(bytes.toString('utf8'), pointer.kind, pointer.commands)
  const previousStory = decode(await readFile(values['previous-receipt'] ?? resolve(previous, '../story-receipt.json')))
  expect(previousStory.status === 'approved' && previousStory.kind === 'lanternwell-story' &&
    previousStory.release === pointer.release && Array.isArray(previousStory.sourceDigests), 'previous Story receipt differs from its book')
  const verified = await verifyInputs(root, await readFile(values.checked), values.receipt && await readFile(values.receipt))
  const standard = values['standard-evidence'] && decode(await readFile(values['standard-evidence']))
  const { edition, evidence } = compileCheckedLanternwell(prior, verified, standard, previousStory.sourceDigests)
  const { scripts, dates, homeStories, memories, opening } = edition.campaign
  const text = canonicalLanternwell(edition)
  const release = sha(text)
  parseLanternwellBook(text, 'accepted', evidence.commands)
  const report = { ...evidence, previous: pointer.release, profile: pointer.profile, release, mode: values.out ? 'candidate' : 'private-compile' }
  if (values.out) {
    const out = resolve(values.out)
    expect(out.split(sep).includes('content') || out.split(sep).includes('.cache'), 'write only to an ignored content staging directory')
    await mkdir(out, { recursive: true })
    const directory = await realpath(out)
    expect(directory.split(sep).includes('content') || directory.split(sep).includes('.cache'), 'staging output left ignored content')
    const story = { version: 1, kind: 'lanternwell-story', status: 'approved', receipt: decode(await readFile(values.receipt)).id,
      release, foundation: 'W131', ranker: evidence.ranker.canon + '/' + evidence.ranker.parties, sourceDigests: evidence.sourceDigests,
      chapters: scripts.map(row => row.chapter), dates: dates.map(dateScope),
      homeScenes: [...homeStories.flatMap(homeStoryScenes), ...dates.flatMap(row => row.story ? homeDateScenes(row.story) : []),
        ...memories.flatMap(row => homeSceneTree(row.scene))].map(row => row.id), opening: opening.map(row => row.id) }
    const write = (name, value) => writeFile(resolve(directory, name), JSON.stringify(value, null, 2) + '\n')
    await Promise.all([write('campaign.json', edition.campaign), write('story-receipt.json', story), write('compile-receipt.json', report)])
  }
  process.stdout.write(JSON.stringify({ ...report, sourceDigests: undefined }, null, 2) + '\n')
}

if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error.message); process.exitCode = 1 })
}

