import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const cli = fileURLToPath(new URL('./lanternwell.mjs', import.meta.url))
const readback = fileURLToPath(new URL('./lanternwell-readback.mjs', import.meta.url))
const publisher = fileURLToPath(new URL('./lanternwell-publish.mjs', import.meta.url))
const resolver = new URL('./register-resolver.mjs', import.meta.url).href
const run = (...args) => spawnSync(process.execPath, [
  '--no-warnings', '--experimental-strip-types', '--import', resolver, cli, ...args,
], { encoding: 'utf8' })
const digest = bytes => createHash('sha256').update(bytes).digest('hex')
const json = async file => JSON.parse(await readFile(file, 'utf8'))
const write = (file, data) => writeFile(file, JSON.stringify(data))

test('compiles a reproducible candidate, retains the prior book, and refuses an incomplete dependency group', async t => {
  const root = await mkdtemp(join(tmpdir(), 'lw1-compiler-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const registers = join(root, 'registers')
  const output = join(root, 'output')
  await mkdir(registers)

  const towns = Array.from({ length: 5 }, (_, i) => ({
    quarter: { id: 'quarter-' + i, name: 'Quarter ' + i },
    city: { id: 'city-' + i, name: 'City ' + i },
    mirror: { id: 'mirror-' + i, name: 'Mirror ' + i, city: 'city-' + i },
  }))
  const world = {
    quarters: towns.map(town => town.quarter), cities: towns.map(town => town.city), regions: towns.map(town => town.mirror),
    areas: [{ id: 'lantern-house', kind: 'house', min: 1 }, ...towns.flatMap(({ quarter, city, mirror }) => [
      { id: quarter.id, kind: 'quarter', min: 0 }, { id: city.id, kind: 'city', min: 2 }, { id: mirror.id, kind: 'hollow', min: 0 },
    ])],
  }
  const places = [{ id: 'well', name: 'Well', area: 'lantern-house', kind: 'well' },
    ...towns.flatMap(({ city }) => [
      { id: city.id + '-station', name: 'Station', area: city.id, kind: 'station' },
      { id: city.id + '-base', name: 'Base', area: city.id, kind: 'base' },
    ])]
  const cast = { leads: ['reed'], cast: ['reed'] }
  const plan = { chapters: [
    { id: 'arrival', order: 1, act: 1, kind: 'free', needs: [], battles: 0, ...cast },
    { id: 'return', order: 2, act: 1, kind: 'ending', needs: ['arrival'], battles: 0, ...cast },
  ] }
  for (const [name, data] of Object.entries({
    world, places: { places }, plan, heroines: { heroines: [{ key: 'reed', name: 'Reed', quarter: 'quarter-0', team: 1, romanceFloor: 'route' }] },
    teams: { teams: [{ number: 1, leader: 'reed', city: 'city-0' }] },
  })) await write(join(registers, name + '.json'), data)

  const flags = ['--registers', registers, '--out', output]
  const rehearsal = run(...flags, '--rehearsal')
  assert.equal(rehearsal.status, 0, rehearsal.stderr)
  const rehearsalIndex = await json(join(output, 'rehearsal-release.json'))
  const rehearsalBook = await json(join(output, 'book.' + rehearsalIndex.release + '.json'))
  assert.equal(rehearsalBook.source, 'rehearsal')
  assert.equal((await json(join(output, 'rehearsal.json'))).campaign, undefined)

  const scripts = join(root, 'scripts.json')
  const compile = async entries => {
    await write(scripts, { version: 1, scripts: entries })
    return run(...flags, '--scripts', scripts)
  }
  const [arrival, returnHome] = rehearsalBook.campaign.scripts
  const first = await compile([arrival])
  assert.equal(first.status, 0, first.stderr)
  const pointer = join(output, 'release.json')
  const priorBytes = await readFile(pointer)
  const prior = JSON.parse(priorBytes)
  assert.equal(prior.kind, 'accepted')
  assert.equal(prior.commands, 2)
  assert.equal(prior.profile, 'accepted')
  const file = join(output, 'book.' + prior.release + '.json')
  const retained = await readFile(file)
  assert.equal(prior.bytes, retained.length)
  assert.equal(prior.release, createHash('sha256').update(retained).digest('hex'))
  assert.equal((await compile([arrival])).stdout, first.stdout)
  assert.deepEqual(await json(pointer), prior)

  const incomplete = await compile([returnHome])
  assert.notEqual(incomplete.status, 0)
  assert.match(incomplete.stderr, /release excludes a prerequisite script: return .* arrival/)
  assert.deepEqual(await json(pointer), prior)
  await write(scripts, { version: 1, scripts: [arrival, returnHome],
    dates: [{ actor: 'reed', place: 'well', minRomance: 1, invitation: 'Will you wait with me?',
      accept: 'We saw the lights.', decline: 'We said goodnight.' }],
    perks: [{ actor: 'reed', lines: { early: 'Here I am.', middle: 'Try the next lamp.', romance: 'Take my hand.', top: 'Homeward.' } }],
  })
  const next = run(...flags, '--scripts', scripts)
  assert.equal(next.status, 0, next.stderr)
  const successor = await json(pointer)
  assert.notEqual(successor.release, prior.release)
  assert.equal(successor.profile, prior.profile)
  assert.deepEqual(await readFile(file), retained)
  const served = join(root, 'served')
  await mkdir(served)
  await writeFile(join(served, 'release.json'), priorBytes)
  await writeFile(join(served, 'book.' + prior.release + '.json'), retained)
  await writeFile(join(served, 'rehearsal.json'), await readFile(join(output, 'rehearsal.json')))
  const expected = createHash('sha256').update(priorBytes).digest('hex')
  const verify = previous => spawnSync(process.execPath, [
    '--no-warnings', '--experimental-strip-types', '--import', resolver, readback, '--candidate', output,
    '--served', served, '--expected-previous', previous,
  ], { encoding: 'utf8' })
  const read = verify(expected)
  assert.equal(read.status, 0, read.stderr)
  const receipt = JSON.parse(read.stdout)
  assert.equal(receipt.candidate.release, successor.release)
  assert.equal(receipt.candidate.playableChapters, 2)
  assert.equal(receipt.candidate.dateRoutes, 1)
  assert.equal(receipt.previous.release, prior.release)
  assert.equal(receipt.rehearsal.release, rehearsalIndex.release)
  assert.equal(receipt.retention.kind, 'compatible')
  assert.match(verify('absent').stderr, /expected previous pointer/)
  assert.deepEqual(await readFile(join(served, 'release.json')), priorBytes)
  await t.test('stages approved standard artifacts, then selects only with both preconditions', async () => {
    const standard = join(root, 'standard')
    const store = join(root, 'fixture-store')
    await Promise.all([mkdir(standard), mkdir(store)])
    const webp = Buffer.from('UklGRh4AAABXRUJQVlA4TBEAAAAvAUAAAAfQzN51t/+BiOh/AAA=', 'base64')
    const sha256 = digest(webp)
    const assetName = 'asset.' + sha256 + '.webp'
    await writeFile(join(standard, assetName), webp)
    const authored = await json(scripts)
    const beat = id => ({ id: 'reed-' + id, place: 'well', lines: ['An invented Home scene.'] })
    authored.homeStories = [{ actor: 'reed', first: beat('first'), visits: [beat('repeat')], courtship: beat('court'),
      date: { invitation: beat('ask'), stay: beat('stay'), decline: beat('decline'),
        nextDay: { stay: beat('next-stay'), decline: beat('next-decline') } } }]
    const homeScenes = ['first', 'repeat', 'court', 'ask', 'stay', 'decline', 'next-stay', 'next-decline'].map(id => 'reed-' + id)
    authored.presentation = {
      version: 1, assets: { 'reed-regular': { sha256, bytes: webp.length } },
      portraits: [{ actor: 'reed', base: 'reed-regular' }],
    }
    await write(scripts, authored)
    const candidate = run(...flags, '--scripts', scripts, '--standard-assets', standard)
    assert.equal(candidate.status, 0, candidate.stderr)
    const manifest = await json(pointer)
    assert.equal(manifest.commands, 3)
    const candidateName = 'book.' + manifest.release + '.json'
    const stagedReview = verify(expected)
    assert.equal(stagedReview.status, 0, stagedReview.stderr)
    assert.equal(JSON.parse(stagedReview.stdout).candidate.standardAssets, 1)
    assert.equal(JSON.parse(stagedReview.stdout).candidate.homeScenes, 8)

    const storeFile = path => join(store, path + '.fixture')
    const seed = (path, bytes, generation) => write(storeFile(path), { generation, bytes: bytes.toString('base64') })
    const contents = async path => Buffer.from((await json(storeFile(path))).bytes, 'base64')
    const rehearsalBytes = await readFile(join(served, 'rehearsal.json'))
    await Promise.all([seed('release.json', priorBytes, '7'), seed('book.' + prior.release + '.json', retained, '1'),
      seed('rehearsal.json', rehearsalBytes, '3')])
    const storyFile = join(root, 'story-receipt.json')
    const artFile = join(root, 'art-receipt.json')
    const story = { version: 1, status: 'approved', kind: 'lanternwell-story', receipt: 'fixture-story',
      release: manifest.release, foundation: 'fixture-foundation', ranker: 'fixture-ranker', sourceDigests: [digest('invented')],
      chapters: ['arrival', 'return'], dates: ['reed'], homeScenes }
    const art = { version: 1, status: 'approved', kind: 'lanternwell-standard-art', receipt: 'fixture-art', release: manifest.release,
      assets: [{ id: 'reed-regular', sha256, format: 'standard', sourceSha256: digest('invented-swatch-source') }] }
    const publish = ({ select = false, storageOnly = false, generation = '7', previous = expected } = {}) => spawnSync(process.execPath, [
      '--no-warnings', '--experimental-strip-types', '--import', resolver, publisher, '--candidate', output,
      '--fixture-store', store, '--story-receipt', storyFile, '--art-receipt', artFile,
      '--expected-generation', generation, '--expected-previous', previous, ...(select ? ['--select'] : []),
      ...(storageOnly ? ['--storage-stage'] : []),
    ], { encoding: 'utf8' })

    await write(storyFile, {})
    await write(artFile, art)
    assert.match(publish().stderr, /approved scoped Story receipt/)
    await write(storyFile, { ...story, chapters: ['arrival'] })
    assert.match(publish().stderr, /exact chapter and date scope/)
    await write(storyFile, { ...story, homeScenes: ['reed-first'] })
    assert.match(publish().stderr, /exact authored Home scenes/)
    await write(storyFile, story)
    await write(artFile, {})
    assert.match(publish().stderr, /approved standard Art receipt/)
    await write(artFile, { ...art, assets: [] })
    assert.match(publish().stderr, /exact release asset set/)
    await write(artFile, art)
    assert.match(publish({ generation: '8' }).stderr, /generation changed/)
    assert.match(publish({ previous: 'absent' }).stderr, /expected previous pointer/)
    await writeFile(join(output, assetName), Buffer.alloc(webp.length))
    assert.match(publish().stderr, /Standard asset missing or invalid/)
    await assert.rejects(readFile(storeFile(candidateName)), { code: 'ENOENT' })
    await writeFile(join(output, assetName), webp)

    assert.match(publish({ storageOnly: true, select: true }).stderr, /cannot select/i)
    assert.match(publish({ storageOnly: true, generation: '6' }).stderr, /generation changed/)
    const storageStage = publish({ storageOnly: true })
    assert.equal(storageStage.status, 0, storageStage.stderr)
    const storageReceipt = JSON.parse(storageStage.stdout)
    assert.equal(storageReceipt.mode, 'storage-staged')
    assert.equal(storageReceipt.previousArchive, expected)
    assert.equal(digest(await contents(candidateName)), manifest.release)
    assert.deepEqual(await contents(assetName), webp)
    assert.deepEqual(await contents('release.json'), priorBytes)
    assert.deepEqual(await contents('rehearsal.json'), rehearsalBytes)
    assert.equal((await json(storeFile('release.json'))).generation, '7')

    const stage = publish()
    assert.equal(stage.status, 0, stage.stderr)
    const receipt = JSON.parse(stage.stdout)
    assert.equal(receipt.mode, 'staged')
    assert.equal(receipt.candidate.standardAssets, 1)
    assert.equal(receipt.retention.kind, 'compatible')
    assert.equal(receipt.previousArchive, expected)
    assert.deepEqual(await contents('release.json'), priorBytes)
    assert.deepEqual(await contents('pointer.' + receipt.previousArchive + '.json'), priorBytes)
    assert.deepEqual(await contents('pointer.' + receipt.rehearsalArchive + '.json'), rehearsalBytes)
    assert.deepEqual(await contents('rehearsal.json'), rehearsalBytes)
    assert.equal(digest(await contents('book.' + rehearsalIndex.release + '.json')), rehearsalIndex.release)
    assert.deepEqual(await contents(assetName), webp)
    assert.equal(digest(await contents(candidateName)), manifest.release)
    assert.equal((await json(storeFile(assetName))).generation, '1')
    assert.equal(publish().status, 0)
    assert.equal((await json(storeFile(assetName))).generation, '1')

    const selected = publish({ select: true })
    assert.equal(selected.status, 0, selected.stderr)
    const published = JSON.parse(selected.stdout)
    assert.equal(published.mode, 'selected')
    assert.equal(published.selection.generation, '8')
    assert.equal(published.selection.pointerSha256, digest(await contents('release.json')))
    assert.equal(JSON.parse(await contents('release.json')).release, manifest.release)
    assert.deepEqual(await contents('book.' + prior.release + '.json'), retained)
    assert.match(publish({ select: true }).stderr, /generation changed/)
    assert.equal((await json(storeFile('release.json'))).generation, '8')
    t.diagnostic('Fixture publication confirmed ' + manifest.release + ', generation 7 → 8, one standard asset and both retained archives.')

    const namedScenes = ['outing-invitation', 'outing-stay', 'outing-goodnight']
    authored.dates.push({ ...authored.dates[0], id: 'outing', label: 'An invented date option', story: {
      invitation: beat(namedScenes[0]), stay: beat(namedScenes[1]), decline: beat(namedScenes[2]),
    } })
    await write(scripts, authored)
    const named = run(...flags, '--scripts', scripts, '--standard-assets', standard)
    assert.equal(named.status, 0, named.stderr)
    const namedManifest = await json(pointer)
    assert.equal(namedManifest.commands, 5)
    await write(artFile, { ...art, release: namedManifest.release })
    const namedStory = { ...story, release: namedManifest.release, dates: ['reed', 'reed/outing'],
      homeScenes: [...homeScenes, ...namedScenes.map(id => 'reed-' + id)] }
    const retainedSelection = { generation: '8', previous: published.selection.pointerSha256 }
    await write(storyFile, { ...namedStory, dates: ['reed', 'reed'] })
    assert.match(publish(retainedSelection).stderr, /exact chapter and date scope/)
    await write(storyFile, { ...namedStory, homeScenes })
    assert.match(publish(retainedSelection).stderr, /exact authored Home scenes/)
    await write(storyFile, namedStory)
    const namedStage = publish({ ...retainedSelection, storageOnly: true })
    assert.equal(namedStage.status, 0, namedStage.stderr)
    const stagedNamed = JSON.parse(namedStage.stdout)
    assert.equal(stagedNamed.candidate.dateRoutes, 2)
    assert.equal(stagedNamed.candidate.homeScenes, 11)
    assert.equal(stagedNamed.retention.kind, 'compatible')
    assert.equal(digest(await contents('release.json')), retainedSelection.previous)

    const core = new URL('./lanternwell-publish-core.mjs', import.meta.url).href
    const fixture = JSON.stringify({ store, output, storyFile, artFile, previous: retainedSelection.previous })
    const rollback = spawnSync(process.execPath, ['--no-warnings', '--experimental-strip-types', '--import', resolver,
      '--input-type=module', '--eval', `
      import assert from 'node:assert/strict'
      import { readFile, readdir } from 'node:fs/promises'
      import { join } from 'node:path'
      import { publishLanternwell } from ${JSON.stringify(core)}
      const inputs = ${fixture}
      const manifest = JSON.parse(await readFile(join(inputs.output, 'release.json')))
      const story = JSON.parse(await readFile(inputs.storyFile))
      const art = JSON.parse(await readFile(inputs.artFile))
      const fixtures = new Map()
      for (const filename of (await readdir(inputs.store)).filter(name => name.endsWith('.fixture'))) {
        const row = JSON.parse(await readFile(join(inputs.store, filename)))
        fixtures.set(filename.slice(0, -8), { bytes: Buffer.from(row.bytes, 'base64'), generation: row.generation })
      }
      const pointer = 'release.json'
      for (const variant of ['previous', 'absent', 'concurrent']) {
        const records = new Map(fixtures)
        if (variant === 'absent') records.delete(pointer)
        const prior = records.get(pointer)
        const newer = Buffer.from('newer operator selection')
        let probes = 0
        const store = {
          get: async path => records.get(path),
          put: async (path, bytes, expected) => {
            assert.equal(records.get(path)?.generation ?? '0', expected)
            const generation = (BigInt(expected) + 1n).toString()
            records.set(path, { bytes, generation })
            return generation
          },
          remove: async (path, expected) => {
            assert.equal(records.get(path)?.generation, expected)
            records.delete(path)
          },
        }
        const run = publishLanternwell({ manifest, story, art, store,
          files: name => readFile(join(inputs.output, name)),
          confirmRuntime: async () => {
            if (++probes === 1) return { build: 'installed' }
            if (variant === 'concurrent') records.set(pointer, { bytes: newer, generation: '40' })
            throw new Error('Invented deployed readiness change')
          },
          expectedPrevious: prior ? inputs.previous : null, expectedGeneration: prior?.generation ?? '0', select: true,
        })
        await assert.rejects(run, variant === 'concurrent' ? /rollback could not be verified/ : /prior selector was restored/)
        assert.equal(probes, 2)
        assert.deepEqual(records.get(pointer)?.bytes, variant === 'concurrent' ? newer : prior?.bytes)
      }
    `], { encoding: 'utf8' })
    assert.equal(rollback.status, 0, rollback.stderr)
  })
  t.diagnostic('Fixture pins for command semantics v2, manifest v1: rehearsal ' + rehearsalIndex.release +
    ', accepted ' + prior.release + ', add-only ' + successor.release)
})

test('a checked successor reuses exact overlapping rows and rejects a changed predecessor key', () => {
  const compiler = new URL('./lanternwell-checked.mjs', import.meta.url).href
  const check = spawnSync(process.execPath, ['--no-warnings', '--experimental-strip-types', '--import', resolver,
    '--input-type=module', '--eval', `
      import assert from 'node:assert/strict'
      import { checkedSuccessorRows } from ${JSON.stringify(compiler)}
      const prior = { actor: 'reed', id: 'walk', place: 'well' }
      const appended = { actor: 'fern', id: 'walk', place: 'cafe' }
      const key = row => row.actor + '/' + row.id
      const compiled = checkedSuccessorRows([prior], [{ ...prior }, appended], key, 'date')
      assert.deepEqual(compiled, [prior, appended])
      assert.equal(compiled[0], prior)
      assert.throws(() => checkedSuccessorRows([prior], [{ ...prior, place: 'cafe' }], key, 'date'),
        /would change the predecessor entry reed\\/walk/)
    `], { encoding: 'utf8' })
  assert.equal(check.status, 0, check.stderr)
})

test('uses exact stable portrait, combat and place bindings when a successor repins standard Art', () => {
  const compiler = new URL('./lanternwell-checked.mjs', import.meta.url).href
  const check = spawnSync(process.execPath, ['--no-warnings', '--experimental-strip-types', '--import', resolver,
    '--input-type=module', '--eval', `
      import assert from 'node:assert/strict'
      import { appendCheckedStandardArt } from ${JSON.stringify(compiler)}
      const asset = digit => ({ sha256: digit.repeat(64), bytes: 28 })
      const base = () => ({
        master: { version: '123456000000', artSha256: 'a'.repeat(64) },
        assets: { 'reed-spring': asset('a') },
        portraits: [{ actor: 'reed', base: 'reed-spring', expressions: {}, outfits: {
          spring: { base: 'reed-spring', expressions: {} },
        } }],
        places: [], scenes: [], dates: [], fronts: [],
      })
      const before = base()
      const standard = {
        masterVersion: '654321000000', artSha256: 'b'.repeat(64), previousMaster: before.master,
        actorCoverage: [
          { actor: 'reed', existingApprovedOn: '2000-01-01', bases: { spring: asset('b') } },
          { actor: 'fern', existingApprovedOn: '2000-01-01', bases: {
            spring: asset('c'), pajamas: asset('d'), 'magical-transformation-var01': asset('e'),
            'magical-transformation-var02': asset('f'),
          } },
        ],
        bindings: {
          assets: { 'court-plate': asset('1'), 'mist-guard': asset('2') },
          places: [{ place: 'court', plate: 'court-plate' }],
          fronts: [{ chapter: 'first-light', node: 'front', foes: { 'mist': 'mist-guard' } }],
        },
      }
      const added = base()
      assert.deepEqual(appendCheckedStandardArt(added, standard, ['reed', 'fern'], false), [])
      assert.deepEqual(added.assets['reed-spring'], before.assets['reed-spring'])
      assert.equal(added.master.version, standard.masterVersion)
      assert.equal(added.portraits[1].base, 'fern-spring')
      assert.equal(added.portraits[1].outfits.pajamas.base, 'fern-pajamas')
      assert.equal(added.portraits[1].outfits['magical-transformation-var02'].base, 'fern-magical-transformation-var02')
      assert.deepEqual(added.places, standard.bindings.places)
      assert.deepEqual(added.fronts, standard.bindings.fronts)
      assert.throws(() => appendCheckedStandardArt(base(), { ...standard, previousMaster: null }, [], false), /exact predecessor pin/)
      assert.throws(() => appendCheckedStandardArt(base(), standard, ['other'], false), /missing exact approved regular base/)
      assert.throws(() => appendCheckedStandardArt(base(), { ...standard, bindings: { assets: { 'reed-spring': asset('b') } } },
        [], false), /change the predecessor asset/)
    `], { encoding: 'utf8' })
  assert.equal(check.status, 0, check.stderr)
})

test('a derived Neutral rechecks the approved source row, literal pixels and exclusive actor outfit', () => {
  const verifier = new URL('./lanternwell-derived-neutral.mjs', import.meta.url).href
  const release = new URL('../../packages/domain/src/lanternwell/release.ts', import.meta.url).href
  const script = `
    import assert from 'node:assert/strict'
    import { createHash } from 'node:crypto'
    import sharp from 'sharp'
    import { canonicalLanternwell } from ${JSON.stringify(release)}
    import { verifyDerivedNeutrals } from ${JSON.stringify(verifier)}
    const sha = data => createHash('sha256').update(data).digest('hex')
    const dimensions = { width: 526, height: 701, channels: 4 }
    const pixels = Buffer.alloc(526 * 701 * 4, 255)
    for (let i = 0; i < pixels.length; i += 4) pixels[i] = (i / 4) % 253
    const source = await sharp(pixels, { raw: dimensions }).png().toBuffer()
    const crop = { x: 1, y: 1, width: 525, height: 700 }
    const neutral = await sharp(source).extract({ ...crop, left: crop.x, top: crop.y }).png().toBuffer()
    const webp = await sharp(neutral).webp({ lossless: true }).toBuffer()
    const rgba = await sharp(neutral).ensureAlpha().raw().toBuffer()
    const id = 'reed-spring'
    const look = { id, approvedOn: '2000-01-01', outfit: 'spring', sha256: sha(source), bytes: source.length,
      width: 526, height: 701, path: 'images/' + id + '.' + sha(source).slice(0, 16) + '.png' }
    const index = Buffer.from(JSON.stringify({ kind: 'universe-art', universe: 'farm-life', looks: [look] }))
    const manifest = { release: '3'.repeat(64) }
    const read = new Map([['source.' + sha(source) + '.png', source], ['neutral.' + sha(neutral) + '.png', neutral]])
    const receipt = { version: 1, kind: 'lanternwell-derived-neutral', receipt: 'invented-derivation', release: manifest.release,
      previousPointer: '4'.repeat(64), sourceIndex: { generation: '7', sha256: sha(index) },
      assets: [{ id, actor: 'reed', outfit: 'spring', sourceSha256: sha(source), sourceOwnerApprovalSha256: sha(canonicalLanternwell(look)),
        crop, pngSha256: sha(neutral), webpSha256: sha(webp), rgbaSha256: sha(rgba) }] }
    const presentation = { assets: { [id]: { sha256: sha(webp), bytes: webp.length } },
      portraits: [{ actor: 'reed', base: id, expressions: { smile: 'separately-approved' },
        outfits: { spring: { base: id, expressions: { smile: 'separately-approved' } } } }],
      places: [], scenes: [], dates: [], fronts: [] }
    const input = { receipt, manifest, presentation, readProof: async name => read.get(name),
      readIndex: async generation => { assert.equal(generation, '7'); return index }, files: async () => webp }
    const changed = part => ({ ...receipt, assets: [{ ...receipt.assets[0], ...part }] })
    assert.deepEqual(await verifyDerivedNeutrals(input), new Map([[id, sha(webp)]]))
    await assert.rejects(verifyDerivedNeutrals({ ...input, receipt: changed({ crop: { ...crop, x: 2 } }) }), /outside the approved source/)
    await assert.rejects(verifyDerivedNeutrals({ ...input, receipt: changed({ crop: { ...crop, x: 0 } }) }), /decoded pixels differ/)
    await assert.rejects(verifyDerivedNeutrals({ ...input, receipt: changed({ sourceOwnerApprovalSha256: 'a'.repeat(64) }) }), /owner-approved/)
    await assert.rejects(verifyDerivedNeutrals({ ...input,
      presentation: { ...presentation, places: [{ place: 'well', plate: id }] } }), /not exclusively/)
  `
  const result = spawnSync(process.execPath, ['--no-warnings', '--experimental-strip-types', '--import', resolver,
    '--input-type=module', '--eval', script], { encoding: 'utf8' })
  assert.equal(result.status, 0, result.stderr)
})

test('the operator requires the exact installed regional build and Firebase denial without a player token', () => {
  const operator = new URL('./lanternwell-operator.mjs', import.meta.url).href
  const result = spawnSync(process.execPath, ['--no-warnings', '--experimental-strip-types', '--import', resolver,
    '--input-type=module', '--eval', `
    import assert from 'node:assert/strict'
    import { verifyLanternwellOperatorRuntime } from ${JSON.stringify(operator)}
    const expectedBuild = '1'.repeat(40)
    const release = '2'.repeat(64)
    const settings = (build, status) => ({ expectedBuild, release, async request(url, request) {
      assert.equal(url.origin, 'https://uma-farm.web.app')
      assert.equal(request.headers, undefined)
      if (url.pathname === '/api/ready') return Response.json({ ok: true, build, regional: true })
      return new Response(null, { status })
    } })
    const readback = await verifyLanternwellOperatorRuntime(settings(expectedBuild, 401))
    assert.equal(readback.build, expectedBuild)
    assert.equal(Object.values(readback.unsignedOwnerRoutes).length, 3)
    await assert.rejects(verifyLanternwellOperatorRuntime(settings('3'.repeat(40), 401)), /does not match/)
    await assert.rejects(verifyLanternwellOperatorRuntime(settings(expectedBuild, 200)), /owner guard returned HTTP 200/)
  `], { encoding: 'utf8' })
  assert.equal(result.status, 0, result.stderr)
})


test('a scoped Home handback checks exact bytes and requires the accepted Story receipt for output', async t => {
  const root = await mkdtemp(join(tmpdir(), 'lw-home-handback-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  await Promise.all(['registers', 'text/home', 'text/world'].map(path => mkdir(join(root, path), { recursive: true })))
  const sources = {
    'registers/heroines.json': { heroines: [{ key: 'reed', team: 1 }] },
    'registers/enemies.json': { slots: [] },
    'text/home/reed.json': { events: [] },
    'text/world/opening.json': { opening: [] },
    'text/world/world.json': { calendarDays: 30 },
  }
  await Promise.all(Object.entries(sources).map(([path, value]) => write(join(root, path), value)))
  const fileHash = path => digest(JSON.stringify(sources[path]))
  const homePath = 'text/home/reed.json'
  const piece = { id: 'home-reed', path: homePath, pointer: '', sha256: fileHash(homePath), fileSha256: fileHash(homePath) }
  const gateLine = 'RELEASE PASS (teams 1–1)'
  await writeFile(join(root, 'gate.log'), gateLine + '\n')
  const gate = { path: 'gate.log', lastLine: gateLine, fileSha256: digest(gateLine + '\n') }
  const closure = {
    schemaVersion: 1, kind: 'Lanternwell scoped Home review handback', ranker: { canon: 1, parties: 1 }, gate,
    registerPins: Object.fromEntries(Object.keys(sources).filter(path => path.startsWith('registers/')).map(path => [path, fileHash(path)])),
    scopedPieces: [piece], consumers: [{ actor: 'reed',
      source: { path: homePath, fileSha256: fileHash(homePath), pieceSha256: fileHash(homePath) } }],
    counts: { reviewPieces: 1, authoredMarriedMornings: 0 },
    compilerSupport: Object.keys(sources).filter(path => path.startsWith('text/world/'))
      .map(path => ({ path, pointer: '', fileSha256: fileHash(path), pieceSha256: fileHash(path) })),
  }
  await write(join(root, 'index.json'), closure)
  const receipt = { status: 'accepted', pins: { ranker: closure.ranker }, pieces: [piece],
    handback: { sourceIndex: { sha256: digest(JSON.stringify(closure)) }, pieceCount: 1, gate } }
  await write(join(root, 'accepted.json'), receipt)
  await write(join(root, 'pending.json'), { ...receipt, status: 'ready-to-issue' })
  const compiler = new URL('./lanternwell-checked.mjs', import.meta.url).href
  const probe = [
    "import assert from 'node:assert/strict'",
    "import { readFile, writeFile } from 'node:fs/promises'",
    "import { join } from 'node:path'",
    "import { verifyInputs } from " + JSON.stringify(compiler),
    "const root = process.argv[1]",
    "const read = name => readFile(join(root, name))",
    "const index = await read('index.json')",
    "const pending = await read('pending.json')",
    "const accepted = await read('accepted.json')",
    "const review = await verifyInputs(root, index)",
    "assert.equal(review.evidence.pieces, 1)",
    "assert.deepEqual(review.closure.consumer[0].chapters, [])",
    "await assert.rejects(verifyInputs(root, index, pending), /exact accepted Story receipt/)",
    "const verified = await verifyInputs(root, index, accepted)",
    "assert.deepEqual(verified.source('text/home/reed.json'), { events: [] })",
    "await writeFile(join(root, 'text/home/reed.json'), '{}')",
    "await assert.rejects(verifyInputs(root, index, accepted), /changed checked piece/)",
  ].join('\n')
  const check = spawnSync(process.execPath, ['--no-warnings', '--experimental-strip-types', '--import', resolver,
    '--input-type=module', '--eval', probe, root], { encoding: 'utf8' })
  assert.equal(check.status, 0, check.stderr)
})

test('projects only a registered additive heroine opening from the checked Story compiler', () => {
  const compiler = new URL('./lanternwell-checked.mjs', import.meta.url).href
  const domain = new URL('../../packages/domain/src/lanternwell/campaign.ts', import.meta.url).href
  const result = spawnSync(process.execPath, ['--no-warnings', '--experimental-strip-types', '--import', resolver, '--input-type=module', '-e',
    `
      import assert from 'node:assert/strict'
      import { createHash } from 'node:crypto'
      import { compileCheckedLanternwell } from ${JSON.stringify(compiler)}
      import { parseLanternwellEdition } from ${JSON.stringify(domain)}
      const oldChapter = { id:'old-bloom', order:1, act:1, kind:'bloom', team:1, leads:['reed'], cast:['reed'], needs:[], battles:0 }
      const start = { ...oldChapter, id:'reed-awakening', order:2 }
      const prior = parseLanternwellEdition({
        version:1, source:'accepted',
        areas:[{id:'lantern-house',name:'House',kind:'house'},{id:'orchard',name:'Orchard',kind:'quarter'},{id:'marsh',name:'Marsh',kind:'city'}],
        places:[{id:'well',name:'Well',kind:'well',area:'lantern-house'}, {id:'market',name:'Market',kind:'venue',area:'orchard'}],
        people:[{id:'reed',name:'Reed',team:1,quarter:'orchard'}], teams:[{number:1,leader:'reed',city:'marsh'}], chapters:[oldChapter],
        campaign:{version:1,scripts:[{chapter:'old-bloom',entry:'well',start:'end',nodes:[{id:'end',kind:'ending'}]}],
          dates:[],perks:[],homeStories:[{actor:'reed',
            first:{id:'reed-first',place:'market',lines:['At the market.']},
            visits:[{id:'reed-visit',place:'market',lines:['Good morning.']}],
          }]},
      })
      const opening = { version:1 }
      const sources = new Map([
        ['text/world/opening.json', opening],
        ['text/world/world.json', {calendarDays:30}],
        ['text/foes.json/foes/unused-foe', {}],
        ['text/chapters/reed-awakening.json', {
          cast:['reed'], leads:['reed'], journal:'We kept the gate open.',
          heroineOpening:{actor:'reed',attack:'market-attack',awakening:'lantern-light'},
          scenes:[
            {id:'market-attack',place:'market',steps:[{narrate:'A bell rings.'}]},
            {id:'lantern-light',place:'market',steps:[{say:'reed',line:'The glass is warm.'}]},
          ],
        }],
      ])
      const previousDigests = [createHash('sha256').update(JSON.stringify(opening)).digest('hex')]
      const inputs = {
        closure:{consumer:[{team:1,lieutenant:'unused-foe',residents:[],chapters:[{
          chapter:start.id,sceneEntry:'market',fights:[],
        }]}],teams:[1]},
        source:(path,pointer='')=>sources.get(path+pointer),
        evidence:{},heroines:[{key:'reed',element:'flame'}],enemies:[],
      }
      assert.throws(()=>compileCheckedLanternwell(prior,inputs,undefined,previousDigests),/missing from the pinned plan/)
      const built=compileCheckedLanternwell(prior,{...inputs,chapterPlan:[oldChapter,start]},undefined,previousDigests)
      assert.equal(built.evidence.commands,10)
      assert.equal(built.evidence.compatibility.kind,'compatible')
      assert.deepEqual(built.edition.chapters,[oldChapter,start])
      assert.deepEqual(built.edition.campaign.scripts[0],prior.campaign.scripts[0])
      const script=built.edition.campaign.scripts[1]
      assert.equal(script.heroineOpening.actor,'reed')
      assert.equal(script.start,script.heroineOpening.attack)
      assert.match(script.heroineOpening.awakening,/^lantern-light-lines-/)
    `], { encoding: 'utf8' })
  assert.equal(result.status, 0, result.stderr)
})
