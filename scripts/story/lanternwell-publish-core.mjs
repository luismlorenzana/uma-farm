// Stage approved private artifacts, verify readback, and only then perform an explicitly requested selection.
import { createHash } from 'node:crypto'
import { canonicalLanternwell, LANTERNWELL_COMMAND_VERSION, LANTERNWELL_RELEASE_FILE, lanternwellBookPath,
  parseLanternwellBook, parseLanternwellManifest } from '../../packages/domain/src/lanternwell/release.ts'
import { homeDateScenes, homeHouseholdScenes, homeSceneTree, homeStoryScenes } from '../../packages/domain/src/lanternwell/home-story.ts'
import { verifyDerivedNeutrals } from './lanternwell-derived-neutral.mjs'
import { dateScope } from '../../packages/domain/src/lanternwell/social.ts'
import { isLanternwellWebp, lanternwellAssetPath } from '../../packages/domain/src/lanternwell/presentation.ts'
import { checkLanternwellPointer, readLanternwellPointer, verifyLanternwellReadback } from '../../packages/domain/src/lanternwell/readback.ts'
import { usesRetiredSplash } from '../../packages/domain/src/story/splash-retirement.ts'

const sha256 = bytes => createHash('sha256').update(bytes).digest('hex')
const decode = bytes => new TextDecoder('utf-8', { fatal: true }).decode(bytes)
const encoded = value => Buffer.from(JSON.stringify(value))
const source = (read, retiredAssets) => ({ read, sha256, decode, retiredAssets })
const assert = (condition, message) => { if (!condition) throw new Error(message) }
const sorted = values => [...values].sort()
const same = (a, b) => JSON.stringify(sorted(a)) === JSON.stringify(sorted(b))
const receiptId = value => typeof value === 'string' && /^[a-zA-Z0-9._:/-]{1,160}$/.test(value)
const generationId = value => typeof value === 'string' && /^(0|[1-9][0-9]*)$/.test(value)
const digestId = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value)

function scopes(manifest, book, story, art, derived) {
  assert(story?.version === 1 && story.kind === 'lanternwell-story' && story.status === 'approved' &&
    story.release === manifest.release && receiptId(story.receipt) && receiptId(story.foundation) &&
    receiptId(story.ranker) && Array.isArray(story.sourceDigests) && story.sourceDigests.length > 0 &&
    story.sourceDigests.every(digestId), 'An approved scoped Story receipt for this exact Lanternwell book is required.')
  assert(art?.version === 1 && art.kind === 'lanternwell-standard-art' && art.status === 'approved' &&
    art.release === manifest.release && receiptId(art.receipt) && Array.isArray(art.assets),
  'An approved standard Art receipt for this exact Lanternwell book is required.')
  const { scripts, dates = [], presentation, homeStories, memories = [], households = [], opening } = book.campaign
  assert(Array.isArray(story.chapters) && same(story.chapters, scripts.map(script => script.chapter)) &&
    Array.isArray(story.dates) && same(story.dates, dates.map(dateScope)), 'Story receipt does not cover the exact chapter and date scope.')
  const scenes = [...(homeStories ?? []).flatMap(homeStoryScenes), ...dates.flatMap(date => date.story ? homeDateScenes(date.story) : []),
    ...memories.flatMap(memory => homeSceneTree(memory.scene)), ...households.flatMap(homeHouseholdScenes)]
  if (scenes.length) {
    assert(Array.isArray(story.homeScenes) && same(story.homeScenes, scenes.map(scene => scene.id)),
      'Story receipt does not cover the exact authored Home scenes.')
  }
  if (opening) {
    assert(Array.isArray(story.opening) && same(story.opening, opening.map(scene => scene.id)),
      'Story receipt does not cover the exact Home opening.')
  }
  const perks = new Set(book.campaign.perks?.map(row => row.actor))
  assert(dates.every(date => perks.has(date.actor)), 'An approved Lanternwell date needs all four bond perk lines.')
  assert(presentation, 'The selected book needs approved standard presentation.')
  if (presentation.master) {
    assert(art.master?.version === presentation.master.version && art.master?.artSha256 === presentation.master.artSha256,
      'Standard Art approval does not match the pinned Platform master index.')
  }
  const portraits = new Set(presentation.portraits.map(row => row.actor))
  const subjects = new Set([...dates.map(date => date.actor), ...(homeStories?.map(row => row.actor) ?? []), ...scripts.flatMap(script => script.nodes.flatMap(node =>
    node.kind === 'encounter' ? node.fighters.map(fighter => fighter.id) : []))])
  for (const actor of subjects) assert(portraits.has(actor), 'Required standard regular base missing for ' + actor)
  const approvals = new Map()
  for (const entry of art.assets) {
    assert(entry && typeof entry.id === 'string' && digestId(entry.sourceSha256) && digestId(entry.sha256) &&
      entry.format === 'standard' && !approvals.has(entry.id), 'Invalid or duplicate standard Art approval.')
    approvals.set(entry.id, entry.sha256)
  }
  for (const [id, digest] of derived) {
    assert(!approvals.has(id), 'A Neutral asset cannot claim both a derived and a creative Art approval.')
    approvals.set(id, digest)
  }
  assert(approvals.size === Object.keys(presentation.assets).length &&
    Object.entries(presentation.assets).every(([id, asset]) => approvals.get(id) === asset.sha256),
  'Standard Art receipt does not cover the exact release asset set.')
  return presentation
}

async function immutable(store, path, bytes) {
  let existing = await store.get(path)
  if (!existing) {
    try { await store.put(path, bytes, '0', true) }
    catch (error) {
      existing = await store.get(path)
      if (!existing) throw error
    }
  }
  const saved = existing ?? await store.get(path)
  assert(saved && Buffer.from(saved.bytes).equals(bytes), 'Immutable Lanternwell object differs: ' + path)
}

async function keepPointer(store, live, kind) {
  const pointer = await readLanternwellPointer(live, kind)
  if (!pointer) return
  const { identity, edition } = await checkLanternwellPointer(live, pointer, kind)
  if (edition.campaign) {
    const book = Buffer.from(canonicalLanternwell(edition))
    await immutable(store, lanternwellBookPath(identity.release), book)
    if (pointer.path === 'catalog.json' || pointer.path === 'rehearsal.json') {
      const pinned = encoded(parseLanternwellManifest({ ...identity, version: 1, bytes: book.length }))
      await immutable(store, 'pointer.' + sha256(pinned) + '.json', pinned)
    }
  }
  await immutable(store, 'pointer.' + pointer.sha256 + '.json', Buffer.from(pointer.bytes))
  return pointer.sha256
}

const sameManifest = (a, b) => canonicalLanternwell(a) === canonicalLanternwell(b)
const pointerGeneration = async store => (await store.get(LANTERNWELL_RELEASE_FILE))?.generation ?? '0'

export async function publishLanternwell({ manifest: input, files, story, art, store, readPublished,
  expectedPrevious, expectedGeneration, select = false, storageOnly = false, derivedNeutral, confirmRuntime, retiredAssets, retiredVisuals, splashRetirement,
  confirmVisualPolicy }) {
  assert(!(select && storageOnly), 'Storage-only staging cannot select a Lanternwell release.')
  assert(generationId(expectedGeneration), 'An exact expected selection generation is required.')
  const manifest = parseLanternwellManifest(input)
  assert(manifest.kind === 'accepted' && manifest.commands >= LANTERNWELL_COMMAND_VERSION,
    'Only a current Accepted Story candidate can be published.')
  const bookPath = lanternwellBookPath(manifest.release)
  const bookBytes = await files(bookPath)
  assert(bookBytes && bookBytes.length === manifest.bytes && sha256(bookBytes) === manifest.release,
    'The candidate book does not match its pin.')
  const book = parseLanternwellBook(decode(bookBytes), 'accepted', manifest.commands)
  const derived = derivedNeutral ? await verifyDerivedNeutrals({
    ...derivedNeutral, manifest, files, presentation: book.campaign.presentation,
  }) : new Map()
  const predecessorPin = derivedNeutral?.receipt.previousPointer
  assert(!predecessorPin || storageOnly || expectedPrevious === predecessorPin,
    'Derived Lanternwell Neutral selection requires its exact live predecessor pointer.')
  const presentation = scopes(manifest, book, story, art, derived)
  const staged = new Map([[bookPath, Buffer.from(bookBytes)]])
  if (splashRetirement) {
    assert(![...art.assets, ...Object.values(presentation.assets)].some(file => usesRetiredSplash(splashRetirement, 'lanternwell', file)),
      'A new Lanternwell release cannot publish an exact retired normal splash.')
  }
  for (const asset of Object.values(presentation.assets)) {
    const path = lanternwellAssetPath(asset.sha256)
    assert(!retiredVisuals?.has(asset.sha256), 'A new Lanternwell release cannot publish an exact retired visual.')
    const bytes = await files(path)
    assert(bytes && bytes.length === asset.bytes && isLanternwellWebp(bytes) && sha256(bytes) === asset.sha256,
      'Standard asset missing or invalid: ' + path)
    staged.set(path, Buffer.from(bytes))
  }

  const live = source(async name => (await store.get(name))?.bytes ?? null, retiredAssets)
  assert(await pointerGeneration(store) === expectedGeneration, 'Selected Lanternwell generation changed.')
  const stagedReader = source(async name => staged.get(name) ?? await live.read(name), retiredAssets)
  const planned = await verifyLanternwellReadback(stagedReader, manifest, expectedPrevious)
  let derivedPredecessor
  if (predecessorPin) {
    let previous = planned
    if (predecessorPin !== expectedPrevious) {
      const bytes = await live.read('pointer.' + predecessorPin + '.json')
      assert(bytes && sha256(bytes) === predecessorPin, 'Derived Lanternwell Neutral predecessor archive is missing or changed.')
      const archived = source(name => name === LANTERNWELL_RELEASE_FILE ? Promise.resolve(bytes) : stagedReader.read(name), retiredAssets)
      previous = await verifyLanternwellReadback(archived, manifest, predecessorPin)
    }
    assert(previous.retention.kind === 'compatible', 'Derived Lanternwell Neutral book is incompatible with its approved predecessor.')
    derivedPredecessor = previous.previous
  }

  const previousArchive = await keepPointer(store, live, 'accepted')
  const rehearsalArchive = await keepPointer(store, live, 'rehearsal')
  assert((previousArchive ?? null) === expectedPrevious && rehearsalArchive === planned.rehearsal.pointerSha256,
    'Lanternwell selected or rehearsal pointer changed before archiving.')
  const entries = [...staged]
  await confirmVisualPolicy?.()
  for (let i = 0; i < entries.length; i += 8) {
    await Promise.all(entries.slice(i, i + 8).map(([path, bytes]) => immutable(store, path, bytes)))
  }
  const next = encoded(manifest)
  const archive = sha256(next)
  await immutable(store, 'pointer.' + archive + '.json', next)
  const approvals = { story: story.receipt, art: art.receipt, foundation: story.foundation, ranker: story.ranker,
    ...(derivedNeutral && { derivedNeutral: derivedNeutral.receipt.receipt, derivedAssets: derived.size, derivedPredecessor }) }
  if (storageOnly) {
    const checked = await verifyLanternwellReadback(live, manifest, expectedPrevious)
    assert(await pointerGeneration(store) === expectedGeneration && checked.rehearsal.pointerSha256 === rehearsalArchive,
      'Lanternwell selection or rehearsal changed during storage staging.')
    return { mode: 'storage-staged', candidate: checked.candidate, previous: checked.previous,
      rehearsal: checked.rehearsal, retention: checked.retention, archive, previousArchive, rehearsalArchive, approvals }
  }
  const operator = confirmRuntime ? await confirmRuntime() : undefined
  const published = readPublished ? source(readPublished, retiredAssets) : undefined
  const verified = await verifyLanternwellReadback(live, manifest, expectedPrevious)
  if (published) {
    const advertised = await readLanternwellPointer(published, 'accepted')
    const checked = await verifyLanternwellReadback(published, manifest, advertised?.sha256 ?? null)
    assert(checked.previous?.path === planned.previous?.path &&
      checked.previous?.release === planned.previous?.release &&
      checked.previous?.commands === planned.previous?.commands && checked.previous?.profile === planned.previous?.profile &&
      checked.rehearsal.release === planned.rehearsal.release && checked.rehearsal.commands === planned.rehearsal.commands,
    'Authenticated Lanternwell reader differs from the selected or rehearsal storage pointer.')
  }
  const before = await readLanternwellPointer(live, 'accepted')
  const practice = await readLanternwellPointer(live, 'rehearsal')
  const original = await store.get(LANTERNWELL_RELEASE_FILE)
  assert((before?.sha256 ?? null) === expectedPrevious && practice?.sha256 === rehearsalArchive &&
    (original?.generation ?? '0') === expectedGeneration,
  'Lanternwell selection or rehearsal changed during publication.')

  let selection
  if (select) {
    await confirmVisualPolicy?.()
    const generation = await store.put(LANTERNWELL_RELEASE_FILE, next, expectedGeneration, false)
    assert(generationId(generation) && generation !== '0', 'The written Lanternwell selection generation is unavailable.')
    try {
      const selected = await store.get(LANTERNWELL_RELEASE_FILE)
      assert(selected?.generation === generation && sha256(selected.bytes) === archive, 'Selected Lanternwell storage readback differs.')
      const confirmation = await verifyLanternwellReadback(live, manifest, archive)
      assert(confirmation.rehearsal.release === planned.rehearsal.release, 'Lanternwell rehearsal changed during selection.')
      if (published) {
        const pointer = await readLanternwellPointer(published, 'accepted')
        assert(pointer?.path === LANTERNWELL_RELEASE_FILE && sameManifest(parseLanternwellManifest(JSON.parse(decode(pointer.bytes))), manifest),
          'Authenticated Lanternwell selected readback differs.')
        const owner = await verifyLanternwellReadback(published, manifest, pointer.sha256)
        assert(owner.rehearsal.release === planned.rehearsal.release, 'Owner rehearsal readback changed during selection.')
      }
      if (confirmRuntime) await confirmRuntime()
      selection = { generation, pointerSha256: archive }
    } catch (error) {
      try {
        const written = await store.get(LANTERNWELL_RELEASE_FILE)
        assert(written?.generation === generation && sha256(written.bytes) === archive,
          'The selector changed after this operator wrote it.')
        if (original) await store.put(LANTERNWELL_RELEASE_FILE, original.bytes, generation, false)
        else await store.remove(LANTERNWELL_RELEASE_FILE, generation)
        const restored = await readLanternwellPointer(live, 'accepted')
        assert((restored?.sha256 ?? null) === expectedPrevious, 'Restored Lanternwell pointer readback differs.')
      } catch (rollback) {
        throw new Error('Lanternwell selection readback failed and rollback could not be verified: ' + rollback.message, { cause: error })
      }
      throw new Error('Lanternwell selection readback failed and the prior selector was restored: ' + error.message, { cause: error })
    }
  }
  return { mode: select ? 'selected' : 'staged', candidate: verified.candidate, previous: planned.previous,
    rehearsal: planned.rehearsal, retention: planned.retention, archive, previousArchive, rehearsalArchive,
    approvals, selection, operator, ownerProbe: !!published }
}
