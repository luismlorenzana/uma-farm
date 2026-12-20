import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { isFarmBaseOutfit } from '../../packages/domain/src/story/farm-base-art.ts'
import { realGcloud } from './ship.mjs'

const hash = bytes => createHash('sha256').update(bytes).digest('hex')
const digest = /^[a-f0-9]{64}$/
const alt = 'https://storage.googleapis.com/storage/v1/b/uma-platform-content/o/'
const outfitSource = /^art\/universes\/farm-life\/images\/[a-z0-9-]+\.[a-f0-9]{16}\.png$/
const canonicalSource = /^character-art\/uma-farm\/[a-z-]+\/base-art\/images\/[a-z0-9-]+\.[a-f0-9]{16,64}\.png$/
const normal = path => /(?:^|[\\/])(?:content|\.cache)(?:[\\/]|$)/.test(path)
  && !/(?:^|[\\/])(?:owner-private|private-art-outbox|private-variants|private|secrets)(?:[\\/]|$)/i.test(path)
const check = (value, message) => { if (!value) throw new Error(message) }

export function neutralRectangle(width, height) {
  const cropWidth = Math.min(Math.round(width * 525 / 1024), Math.floor(height * 3 / 4))
  const cropHeight = Math.round(cropWidth * 4 / 3)
  return { left: Math.floor((width - cropWidth) / 2), top: Math.min(Math.round(height / 128), height - cropHeight),
    width: cropWidth, height: cropHeight }
}

export async function deriveNeutral(sharp, bytes, expected) {
  check(hash(bytes) === expected.sha256 && bytes.length === expected.bytes, 'The normal source bytes differ from approval.')
  const open = raw => sharp(raw, { limitInputPixels: 16_777_216 })
  const source = await open(bytes).metadata()
  check(source.format === 'png' && source.width === expected.width && source.height === expected.height,
    'The normal source dimensions differ from approval.')
  const crop = neutralRectangle(source.width, source.height)
  const literal = open(bytes).extract(crop).ensureAlpha()
  const [rgba, webp] = await Promise.all([literal.clone().raw().toBuffer(), literal.webp({ lossless: true }).toBuffer()])
  const unpacked = await open(webp).ensureAlpha().raw().toBuffer()
  check(rgba.equals(unpacked) && rgba.length === crop.width * crop.height * 4, 'The Neutral must preserve source pixels.')
  return { webp, crop, rgbaSha256: hash(rgba), sha256: hash(webp) }
}

async function run() {
  const folder = resolve(process.argv[2] ?? '')
  check(normal(folder), 'Use an ignored normal-art content directory.')
  const selected = JSON.parse(await readFile(resolve(folder, 'derived-neutral-source-selection.json'), 'utf8'))
  const cache = resolve(folder, 'neutral-objects')
  await mkdir(cache, { recursive: true })
  const sign = realGcloud(['auth', 'print-access-token'])
  check(sign.ok && sign.stdout.trim(), 'Normal Farm Art authentication is unavailable.')
  async function read(key, generation) {
    const query = new URLSearchParams({ alt: 'media', ...(generation ? { generation, ifGenerationMatch: generation } : {}) })
    const url = alt + encodeURIComponent(key) + '?' + query
    for (let attempt = 0; attempt < 3; attempt++) {
      const response = await fetch(url, { headers: { Authorization: 'Bearer ' + sign.stdout.trim() }, signal: AbortSignal.timeout(45000) })
      if (response.ok) return Buffer.from(await response.arrayBuffer())
      if (response.status === 404) return null
      if (attempt === 2 || (response.status !== 429 && response.status < 500)) {
        throw new Error('Signed normal source readback failed with HTTP ' + response.status + '.')
      }
    }
  }
  const source = selected.sourceIndex
  check(source.key === 'art/universes/farm-life/index.json' && /^\d+$/.test(source.generation)
    && digest.test(source.sha256), 'Expected the normal Farm source index pin.')
  const sourceBytes = await read(source.key, source.generation)
  check(sourceBytes && hash(sourceBytes) === source.sha256, 'Normal Farm source index readback differs.')
  const index = JSON.parse(sourceBytes)
  check(index.kind === 'universe-art' && index.universe === 'farm-life' && Array.isArray(index.looks), 'Expected Farm Base Art.')
  const looks = new Map(index.looks.map(row => [row.path, row]))
  const rows = [...selected.valley, ...selected.lanternwell]
  const unique = new Map(rows.map(row => [row.look.sha256, row]))
  const { default: sharp } = await import('sharp')
  const tasks = [...unique]
  const finished = new Map()
  const held = []
  let next = 0
  await Promise.all(Array.from({ length: 7 }, async () => {
    while (next < tasks.length) {
      const [sourceSha256, row] = tasks[next++]
      const { sourceKey, canonicalKey } = row
      const look = looks.get(row.look.path)
      check(look && JSON.stringify(look) === JSON.stringify(row.look) && !look.kind && !look.duo &&
        (look.category === undefined || look.category === 'base-art') && isFarmBaseOutfit(look.outfit) &&
        /^\d{4}-\d{2}-\d{2}$/.test(look.approvedOn) && sourceKey === 'art/universes/farm-life/' + look.path &&
        look.sha256 === sourceSha256 && outfitSource.test(sourceKey) && canonicalSource.test(canonicalKey),
      'Selection includes a source outside the exact approved normal Base Art scope.')
      try {
        const bytes = await read(canonicalKey) ?? await read(sourceKey)
        check(bytes, 'Source unavailable at its signed normal keys.')
        const neutral = await deriveNeutral(sharp, bytes, look)
        await writeFile(resolve(cache, neutral.sha256 + '.webp'), neutral.webp)
        finished.set(sourceSha256, { sha256: neutral.sha256, bytes: neutral.webp.length, sourceSha256,
          sourceRowSha256: hash(JSON.stringify(look)), sourceKey, canonicalKey, crop: neutral.crop, rgbaSha256: neutral.rgbaSha256 })
      } catch (error) {
        held.push({ sourceSha256, reason: error instanceof Error ? error.message : String(error) })
      }
      if ((finished.size + held.length) % 100 === 0) console.log(JSON.stringify({ prepared: finished.size, held: held.length, total: tasks.length }))
    }
  }))
  const bindings = entries => entries.flatMap(row => {
    const output = finished.get(row.look.sha256)
    return output ? [{ actor: row.actor, outfit: row.outfit, ...output }] : []
  })
  const report = { sourceIndex: source, valley: bindings(selected.valley), lanternwell: bindings(selected.lanternwell), held }
  await writeFile(resolve(folder, 'derived-neutral-pixel-proof.json'), JSON.stringify(report, null, 2) + '\n')
  console.log(JSON.stringify({ sources: tasks.length, prepared: finished.size, held: held.length, valley: report.valley.length,
    lanternwell: report.lanternwell.length }))
}

if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) run().catch(error => {
  console.error(error instanceof Error ? error.message : String(error))
  process.exitCode = 1
})
