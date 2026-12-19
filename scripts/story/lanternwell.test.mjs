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
const resolver = new URL('./register-resolver.mjs', import.meta.url).href
const run = (...args) => spawnSync(process.execPath, [
  '--no-warnings', '--experimental-strip-types', '--import', resolver, cli, ...args,
], { encoding: 'utf8' })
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
  t.diagnostic('Fixture pins for command semantics v2, manifest v1: rehearsal ' + rehearsalIndex.release +
    ', accepted ' + prior.release + ', add-only ' + successor.release)
})
