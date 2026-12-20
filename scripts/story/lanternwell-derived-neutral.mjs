import { createHash } from 'node:crypto'
import { canonicalLanternwell } from '../../packages/domain/src/lanternwell/release.ts'
import { lanternwellAssetPath } from '../../packages/domain/src/lanternwell/presentation.ts'
import { isFarmBaseOutfit } from '../../packages/domain/src/story/farm-base-art.ts'

const hash = bytes => createHash('sha256').update(bytes).digest('hex')
const isDigest = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value)
const isKey = value => typeof value === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)
const require = (ok, reason) => { if (!ok) throw new Error('Derived Lanternwell Neutral: ' + reason) }

export async function verifyDerivedNeutrals({ receipt, manifest, presentation, readProof, readIndex, files }) {
  require(receipt?.version === 1 && receipt.kind === 'lanternwell-derived-neutral' &&
    receipt.release === manifest.release && isKey(receipt.receipt) && isDigest(receipt.previousPointer) &&
    typeof receipt.sourceIndex?.generation === 'string' && /^[1-9][0-9]*$/.test(receipt.sourceIndex.generation) &&
    isDigest(receipt.sourceIndex.sha256) && Array.isArray(receipt.assets) && receipt.assets.length > 0,
  'missing exact release, predecessor or Farm source index proof')
  require(typeof readProof === 'function' && typeof readIndex === 'function', 'source proof reader is unavailable')
  const sourceBytes = await readIndex(receipt.sourceIndex.generation)
  require(sourceBytes && hash(sourceBytes) === receipt.sourceIndex.sha256, 'published Farm source index hash differs')
  const index = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(sourceBytes))
  require(index?.kind === 'universe-art' && index.universe === 'farm-life' && Array.isArray(index.looks),
    'expected the published normal Farm Art index')
  const looks = new Map()
  for (const look of index.looks) {
    if (!looks.has(look.id)) looks.set(look.id, look)
    else looks.set(look.id, null)
  }
  const actorPortraits = new Map(presentation.portraits.map(row => [row.actor, row]))
  const otherUses = new Set([
    ...presentation.portraits.flatMap(portrait =>
      [portrait, ...Object.values(portrait.outfits ?? {})].flatMap(layer => Object.values(layer.expressions))),
    ...presentation.places.map(row => row.plate),
    ...presentation.scenes.map(row => row.plate),
    ...presentation.dates.map(row => row.plate),
    ...presentation.fronts.flatMap(row => [...Object.values(row.fighters), ...Object.values(row.foes)]),
  ])
  const seen = new Map()
  const { default: sharp } = await import('sharp')
  const open = data => sharp(data, { limitInputPixels: 16_777_216 })
  const decode = async data => open(data).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  for (const row of receipt.assets) {
    require(isKey(row?.actor) && isFarmBaseOutfit(row.outfit) && row.id === row.actor + '-' + row.outfit &&
      !seen.has(row.id) && [row.sourceSha256, row.sourceOwnerApprovalSha256, row.pngSha256, row.webpSha256, row.rgbaSha256].every(isDigest),
    'invalid or duplicate actor, outfit or media digest')
    const look = looks.get(row.id)
    require(look && look.outfit === row.outfit && look.kind === undefined && !look.duo &&
      (look.category === undefined || look.category === 'base-art') &&
      typeof look.approvedOn === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(look.approvedOn) &&
      look.sha256 === row.sourceSha256 && look.path === 'images/' + row.id + '.' + look.sha256.slice(0, 16) + '.png' &&
      hash(canonicalLanternwell(look)) === row.sourceOwnerApprovalSha256,
    'no exact owner-approved standard source row for ' + row.id)
    const asset = presentation?.assets[row.id]
    const portrait = actorPortraits.get(row.actor)
    const layer = portrait?.outfits?.[row.outfit]
    require(asset && layer?.base === row.id && (row.outfit !== 'spring' || portrait.base === row.id) &&
      asset.sha256 === row.webpSha256 && !otherUses.has(row.id) &&
      presentation.portraits.every(entry =>
        (entry.base !== row.id || entry.actor === row.actor && row.outfit === 'spring') &&
        Object.entries(entry.outfits ?? {}).every(([slot, look]) =>
          look.base !== row.id || entry.actor === row.actor && slot === row.outfit)),
    'asset is not exclusively the exact Neutral base for ' + row.id)
    const { x, y, width, height } = row.crop ?? {}
    require(Number.isSafeInteger(x) && Number.isSafeInteger(y) && x >= 0 && y >= 0 && width === 525 && height === 700 &&
      Number.isSafeInteger(look.width) && Number.isSafeInteger(look.height) && x <= look.width - width && y <= look.height - height,
    'crop is outside the approved source for ' + row.id)
    const [full, neutral, webp] = await Promise.all([
      readProof('source.' + row.sourceSha256 + '.png'),
      readProof('neutral.' + row.pngSha256 + '.png'),
      files(lanternwellAssetPath(row.webpSha256)),
    ])
    require(full && full.length === look.bytes && hash(full) === row.sourceSha256 &&
      neutral && hash(neutral) === row.pngSha256 && webp && webp.length === asset.bytes && hash(webp) === row.webpSha256,
    'source, crop or game bytes differ for ' + row.id)
    const [sourceMeta, pngMeta, webpMeta] = await Promise.all([open(full).metadata(), open(neutral).metadata(), open(webp).metadata()])
    require(sourceMeta.format === 'png' && sourceMeta.width === look.width && sourceMeta.height === look.height &&
      pngMeta.format === 'png' && webpMeta.format === 'webp' &&
      [pngMeta, webpMeta].every(info => info.width === width && info.height === height),
    'unexpected source or Neutral format and dimensions for ' + row.id)
    const [expected, png, packed] = await Promise.all([
      open(full).extract({ left: x, top: y, width, height }).ensureAlpha().raw().toBuffer(),
      decode(neutral), decode(webp),
    ])
    require(expected.length === width * height * 4 && hash(expected) === row.rgbaSha256 &&
      expected.equals(png.data) && expected.equals(packed.data), 'decoded pixels differ from the literal rectangle for ' + row.id)
    seen.set(row.id, row.webpSha256)
  }
  return seen
}
