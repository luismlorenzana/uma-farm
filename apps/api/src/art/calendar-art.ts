import { createHash } from 'node:crypto'
import { resolve } from 'node:path'
import { BucketFileSource, DirectoryFileSource, PrivatePackModule, type FileSource } from '@luismlorenzana/uma-server/content'
import { CALENDAR_ART_ARCHIVE, CALENDAR_ART_BOUND_FILE, CALENDAR_ART_POINTER, CALENDAR_RETIRED_VISUALS_FILE, calendarArtArchive, DERIVED_VISUALS_FILE, FARM_STANDARD_SPLASH_RETIREMENT_PATH, parseCalendarArt, parseDerivedVisuals,
  parseStandardSplashRetirement, usesRetiredSplash } from '@farm/domain'

const sha = (value: Uint8Array) => createHash('sha256').update(value).digest('hex')
const json = (value: Uint8Array) => JSON.parse(Buffer.from(value).toString('utf8')) as unknown

export function calendarArtReader(source: FileSource, privateBucket = false, now = Date.now): FileSource {
  async function open(revision: string | undefined) {
    const file = revision ? calendarArtArchive(revision) : CALENDAR_ART_POINTER
    const raw = await source.read('calendar-art/' + file)
    if (!raw) return null
    const body = json(raw)
    const art = parseCalendarArt(body)
    if (revision && art.revision !== revision) throw new Error('Farm calendar presentation archive identity differs.')
    if (!revision) {
      const archive = await source.read('calendar-art/' + calendarArtArchive(art.revision))
      if (!archive || sha(archive) !== sha(raw)) throw new Error('Farm calendar presentation archive differs from selection.')
    }
    const [retirement, valleyVisuals, lanternwellVisuals] = await Promise.all([
      source.read(FARM_STANDARD_SPLASH_RETIREMENT_PATH),
      source.read(CALENDAR_RETIRED_VISUALS_FILE),
      source.read('lanternwell/' + DERIVED_VISUALS_FILE),
    ])
    if (privateBucket && (!retirement || !valleyVisuals)) throw new Error('Farm standard art retirement policy is missing.')
    const policy = retirement && parseStandardSplashRetirement(json(retirement))
    const old = new Set([
      ...(valleyVisuals ? parseDerivedVisuals(json(valleyVisuals), 'valley').retired : []),
      ...(policy ? policy.valley : []),
      ...(lanternwellVisuals ? parseDerivedVisuals(json(lanternwellVisuals), 'lanternwell').retired : []),
    ])
    const revoked = new Set(art.revoked)
    for (const file of art.files.values()) {
      if (old.has(file.sha256) || old.has(file.sourceSha256) ||
          policy && (usesRetiredSplash(policy, 'valley', file) || usesRetiredSplash(policy, 'lanternwell', file))) {
        revoked.add(file.path)
      }
    }
    return { raw: revoked.size ? Buffer.from(JSON.stringify({ ...body as object, revoked: [...revoked] })) : raw, art, revoked }
  }
  const cache = new Map<string | undefined, { until: number; read: ReturnType<typeof open> }>()
  return { async read(path) {
    const archive = CALENDAR_ART_ARCHIVE.exec(path)
    const object = CALENDAR_ART_BOUND_FILE.exec(path)
    if (path !== CALENDAR_ART_POINTER && !archive && !object) return null
    const revision = archive?.[1] ?? object?.[1]
    const nowMs = now()
    for (const [pin, row] of cache) if (row.until <= nowMs) cache.delete(pin)
    let pending = cache.get(revision)
    if (!pending) {
      const read = open(revision)
      pending = { until: nowMs + 5000, read }
      cache.set(revision, pending)
      void read.catch(() => { if (cache.get(revision)?.read === read) cache.delete(revision) })
    }
    const selected = await pending.read
    if (!object) return selected?.raw ?? null
    const file = selected?.art.files.get(object[2]!)
    if (!file || selected?.revoked.has(file.path)) return null
    const bytes = await source.read('calendar-art/' + file.path)
    return bytes && bytes.length === file.bytes && sha(bytes) === file.sha256 ? bytes : null
  } }
}

export const calendarArtModule = () => PrivatePackModule.forRoot({
  route: 'calendar-art',
  source: calendarArtReader(process.env.STORY_BUCKET ? new BucketFileSource(process.env.STORY_BUCKET) :
    new DirectoryFileSource(resolve(process.cwd(), process.env.CALENDAR_ART_DIR ?? 'content')), Boolean(process.env.STORY_BUCKET)),
  allow: [CALENDAR_ART_POINTER, CALENDAR_ART_ARCHIVE, CALENDAR_ART_BOUND_FILE],
})
