import assert from 'node:assert/strict'
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { randomBytes } from 'node:crypto'
import { join } from 'node:path'
import test from 'node:test'
import { checkSize, devOnlyInBuild, entrySrc, LAZY_MODULES, lazyInInitial, MAIN_JS_BUDGET } from './check-size.mjs'
import { chunkModules } from './chunk-modules.mjs'

async function fixture(fn, { mainBytes = 1_000, chunks = { 'assets/main.js': ['src/main.tsx'] }, lazyFile = false } = {}) {
  const root = await mkdtemp(join(tmpdir(), 'size-test-'))
  try {
    await mkdir(join(root, '.vite'))
    await mkdir(join(root, 'assets'))
    await writeFile(join(root, 'index.html'), '<script crossorigin src="/assets/main.js" type="module"></script>')
    const manifest = { 'index.html': { file: 'assets/main.js', isEntry: true, dynamicImports: ['lazy'] }, lazy: { file: 'assets/lazy.js' } }
    await writeFile(join(root, '.vite/manifest.json'), JSON.stringify(manifest))
    await writeFile(join(root, 'assets/main.js'), noise(mainBytes))
    if (lazyFile) await writeFile(join(root, 'assets/lazy.js'), noise(400_000))
    if (chunks) await writeFile(join(root, '.vite/chunks.json'), JSON.stringify(chunks))
    await fn(root)
  } finally { await rm(root, { recursive: true, force: true }) } // Only this freshly created fixture directory.
}
// Incompressible text: random bytes as base64, so gzip can't shrink it below the budget.
const noise = (length) => randomBytes(length).toString('base64').slice(0, length)

test('the budget is the platform rule, 180 KB', () => assert.equal(MAIN_JS_BUDGET, 180_000))

test('a small entry passes, and a large lazy chunk does not count', () => fixture(async (root) => {
  const result = await checkSize(root)
  assert.equal(result.entry, 'assets/main.js')
}, { lazyFile: true }))

test('an entry over the budget fails', () => fixture(async (root) => {
  await assert.rejects(checkSize(root), /exceeds 180000/)
}, { mainBytes: 400_000 }))

test('a missing chunk map fails', () => fixture(async (root) => {
  await assert.rejects(checkSize(root), /chunks\.json/)
}, { chunks: null }))

test('the build plugin writes the modules each chunk renders, and skips empty and virtual ones', () => fixture(async (root) => {
  const plugin = chunkModules(), code = { renderedLength: 9 }
  plugin.configResolved({ root })
  plugin.writeBundle({ dir: root }, {
    'assets/main.js': { type: 'chunk', fileName: 'assets/main.js', modules: { [join(root, 'src/main.tsx') + '?v=1']: code, [join(root, 'src/types.ts')]: { renderedLength: 0 }, '\0virtual': code } },
    'assets/main.css': { type: 'asset', fileName: 'assets/main.css' },
  })
  assert.deepEqual(JSON.parse(await readFile(join(root, '.vite/chunks.json'), 'utf8')), { 'assets/main.js': ['src/main.tsx'] })
}, { chunks: null }))

test('a lazy module rendered in the initial JS fails', () => {
  assert.deepEqual(lazyInInitial({ 'assets/main.js': ['src/scene/engine.ts'] }, ['assets/main.js'], ['src/scene/engine.ts']),
    ['src/scene/engine.ts (assets/main.js)'])
})

test('the drawing libraries load on demand, by suffix through pnpm\'s store', () => {
  const three = '../../node_modules/.pnpm/three@0.187.0/node_modules/three/build/three.module.js'
  const phaser = '../../node_modules/.pnpm/phaser@4.2.1/node_modules/phaser/dist/phaser.esm.js'
  assert.equal(lazyInInitial({ 'assets/main.js': [three, phaser, 'src/main.tsx'] }, ['assets/main.js'], LAZY_MODULES).length, 2)
})

test('the HTML must have exactly one module entry', () => {
  assert.equal(entrySrc('<script type="module" src="/assets/a.js"></script>'), '/assets/a.js')
  assert.throws(() => entrySrc('<script src="/a.js"></script>'))
})

test("no chunk of a production build holds what's only for tests, lazy or not", async () => {
  const devOnly = ['src/story/stand-in.ts', 'src/story/stand-in/'], standIn = ['src/story/stand-in.ts', 'src/story/stand-in/one.json']
  assert.deepEqual(devOnlyInBuild({ 'assets/main.js': ['src/main.tsx'], 'assets/load.js': ['src/story/load.ts', ...standIn] }, devOnly),
    standIn.map((id) => `${id} (assets/load.js)`))
  assert.deepEqual(devOnlyInBuild({ 'assets/load.js': ['src/story/load.ts', 'src/story/release.ts'] }, devOnly), [])
  await fixture(async (root) => {
    await assert.rejects(checkSize(root, undefined, undefined, devOnly), /only for tests: src\/story\/stand-in\.ts \(assets\/lazy\.js\)/)
  }, { chunks: { 'assets/main.js': ['src/main.tsx'], 'assets/lazy.js': [standIn[0]] } })
})
