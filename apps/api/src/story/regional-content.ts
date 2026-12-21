import { createHash } from 'node:crypto'
import { resolve } from 'node:path'
import { DirectoryFileSource, BucketFileSource, PrivatePackModule, type FileSource } from '@luismlorenzana/uma-server/content'
import { acceptsTierBuild, activeTierMembers, DERIVED_NEUTRAL_PATH, DERIVED_VISUALS_FILE, derivedNeutralPath, isTierPath, nightRetirementPath, OFFICIAL_VALLEY_POINTER, outingRetirementPath,
  parseDerivedVisuals, parseFarmPlates, parseNightRetirement, parseStandardSplashRetirement, parseTierRelease,
  SPLASH_RETIREMENT_FILE, tierFiles, TIER_POINTER, validateTierIndexes,
  type RetainedEdition, type TierFile, type TierRelease } from '@farm/domain'

const json = (bytes: Uint8Array) => JSON.parse(Buffer.from(bytes).toString('utf8')) as unknown
const encoded = (value: unknown) => Buffer.from(JSON.stringify(value))
const digest = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex')
const match = (stored: Uint8Array | null, file: TierFile): stored is Uint8Array =>
  stored !== null && stored.length === file.bytes && digest(stored) === file.sha256

/** Uses the promoted pointer as the only authority for content paths in regional mode. */
export class RegionalContent {
  private cached?: { until: number; read: ReturnType<RegionalContent['open']> }
  private readonly snapshots = new Map<string, ReturnType<RegionalContent['openSnapshot']>>()
  private detachment?: {
    fingerprint: string
    night?: Uint8Array
    outing?: Uint8Array
    proof: Promise<ReadonlySet<string>>
  }
  private derived?: { fingerprint: string; sha256: string; read: ReturnType<RegionalContent['openDerived']> }
  private splash?: { fingerprint: string; read: ReturnType<RegionalContent['openSplash']> }
  constructor(private readonly source: FileSource | null, private readonly build: string, private readonly now = Date.now, private readonly family?: 'official') {}
  get enabled(): boolean { return this.source !== null }

  private async open() {
    const raw = await this.source?.read(TIER_POINTER)
    if (!raw) return null
    const release = parseTierRelease(json(raw))
    if (release.family !== this.family) throw new Error('This release belongs to another Valley profile.')
    if (!acceptsTierBuild(release, this.build)) throw new Error('Regional content needs a compatible app build.')
    const [roster, story, master] = await Promise.all([release.roster, release.story, release.master].map(file => this.verified(file)))
    if (!roster || !story || !master) throw new Error('Regional release indexes are missing.')
    const { roster: selection } = validateTierIndexes(release, json(roster), json(story))
    if (release.plates) {
      const plates = await this.verified(release.plates)
      if (!plates) throw new Error('The regional Base Art selection is missing.')
      parseFarmPlates(json(plates), release, selection)
    }
    const manifest = json(master) as { version?: unknown; createdAt?: unknown; files?: TierFile[] }
    if (typeof manifest.version !== 'string' || !/^[a-f0-9]{12}$/.test(manifest.version) || !Array.isArray(manifest.files)) {
      throw new Error('The scoped master manifest is invalid.')
    }
    const files = new Map(tierFiles(release).map(entry => [entry.path, entry]))
    const byHash = new Map(release.files.filter(file => file.path.startsWith('master/')).map(entry => [entry.sha256, entry]))
    const masterFiles = new Map<string, TierFile>()
    for (const row of manifest.files) {
      const file = byHash.get(row.sha256)
      if (!file || file.bytes !== row.bytes || masterFiles.has(row.path)) throw new Error('Master file is outside the scoped release.')
      masterFiles.set(row.path, file)
    }
    const fingerprint = digest(raw)
    const [detached, derived, splash] = await Promise.all([
      this.detachedFor(fingerprint, release, files), this.derivedFor(fingerprint, release), this.splashFor(fingerprint, release),
    ])
    const baseProjection = derived && json(derived.raw) as { retired: readonly string[] } | undefined
    const projection = splash?.paths.size ? { ...derived, raw: encoded({
      ...(baseProjection ?? { version: 1, scope: 'valley', pins: splash.masters, portraits: [] }),
      retired: [...new Set([...(baseProjection?.retired ?? []), ...splash.hashes])],
    }) } : derived
    return { raw, release, residents: activeTierMembers(selection).length, files, master, masterFiles, derived: projection,
      detached: new Set([...detached, ...(derived?.detached ?? []), ...(splash?.paths ?? [])]), version: manifest.version, createdAt: manifest.createdAt }
  }

  private async openSplash(release: TierRelease, raw: Uint8Array) {
    const restriction = parseStandardSplashRetirement(json(raw))
    const scopes = [release, ...(await Promise.all((release.retained ?? []).map(ref => this.snapshot(ref)))).map(row => row.release)]
    const masters = [...new Set(scopes.map(row => row.master.sha256))]
    const files = scopes.flatMap(row => row.files).filter(file =>
      /^master\/object\.[a-f0-9]{64}\.(?:webp|png)$/.test(file.path) && restriction.valley.has(file.sha256))
    const paths = new Set(files.map(file => file.path))
    const hashes = new Set(files.map(file => file.sha256))
    if ([...restriction.valleyMasters].every(pin => masters.includes(pin)) && hashes.size !== restriction.valley.size) {
      throw new Error('The Farm splash retirement does not match the verified Valley editions.')
    }
    return { paths, hashes, masters }
  }

  private async splashFor(fingerprint: string, release: TierRelease) {
    if (this.splash?.fingerprint === fingerprint) return this.splash.read
    const raw = await this.source?.read(SPLASH_RETIREMENT_FILE)
    if (!raw) return
    const read = this.openSplash(release, raw)
    this.splash = { fingerprint, read }
    void read.catch(() => { if (this.splash?.read === read) this.splash = undefined })
    return read
  }

  private async openDerived(fingerprint: string, release: TierRelease, raw: Uint8Array) {
    const envelope = json(raw) as { activeSha256?: string }
    const selection = parseDerivedVisuals(envelope, 'valley')
    const releases = [release, ...(await Promise.all((release.retained ?? []).map(ref => this.snapshot(ref)))).map(row => row.release)]
    if (envelope.activeSha256 !== fingerprint || releases.some(row => !selection.pins.has(row.master.sha256))) {
      throw new Error('The derived visuals do not cover the opened Valley scopes.')
    }
    const detached = new Set(releases.flatMap(row => row.files).filter(file =>
      /^master\/(?:object\.[a-f0-9]{64}\.(?:webp|png)|plate\.[a-f0-9]{64}\.png)$/.test(file.path) &&
      selection.retired.has(file.sha256)).map(file => file.path))
    const hashes = new Set([...detached].map(path => path.split('.')[1]))
    if (hashes.size !== selection.retired.size) throw new Error('A derived visual retirement is outside the verified Valley scopes.')
    const neutral = new Map<string, TierFile>()
    for (const layers of selection.portraits.values()) for (const file of layers.values()) {
      const path = derivedNeutralPath(file.sha256)
      if (neutral.has(path) && neutral.get(path)?.bytes !== file.bytes) throw new Error('Conflicting derived visual sizes.')
      neutral.set(path, { path, sha256: file.sha256, bytes: file.bytes })
    }
    return { raw, detached, neutral }
  }

  private async derivedFor(fingerprint: string, release: TierRelease) {
    const raw = await this.source?.read('master/derived-visuals.' + fingerprint + '.json')
    if (!raw) return
    const sha256 = digest(raw)
    if (this.derived?.fingerprint === fingerprint && this.derived.sha256 === sha256) return this.derived.read
    const read = this.openDerived(fingerprint, release, raw)
    this.derived = { fingerprint, sha256, read }
    void read.catch(() => { if (this.derived?.read === read) this.derived = undefined })
    return read
  }

  async ready(): Promise<boolean> {
    return !this.enabled || (await this.current()) !== null
  }

  async officialEdition() {
    if (this.family !== 'official') return null
    const current = await this.current()
    return current ? { edition: current.release.roster.sha256, residents: current.residents } : null
  }

  async detachedStandardVisuals(): Promise<number> {
    return (await this.current())?.detached.size ?? 0
  }

  private async detachedFor(fingerprint: string, release: TierRelease, files: ReadonlyMap<string, TierFile>) {
    const prior = this.detachment?.fingerprint === fingerprint ? this.detachment : undefined
    if (prior?.night && prior.outing) return prior.proof
    const [night, outing] = await Promise.all([
      prior?.night ?? this.source?.read(nightRetirementPath(fingerprint)),
      prior?.outing ?? this.source?.read(outingRetirementPath(fingerprint)),
    ])
    if (!night && !outing) return new Set<string>()
    if (prior && (night ?? undefined) === prior.night && (outing ?? undefined) === prior.outing) return prior.proof
    const proof = (async () => {
      const allowed = new Map(files)
      for (const ref of release.retained ?? []) {
        const archived = await this.snapshot(ref)
        const old = archived.release
        const [roster, story, master] = await Promise.all([old.roster, old.story, old.master].map(file => this.verified(file)))
        if (!roster || !story || !master) throw new Error('A cold Valley archive is missing immutable indexes.')
        validateTierIndexes(old, json(roster), json(story))
        for (const file of archived.files.values()) allowed.set(file.path, file)
      }
      const retired = new Set(night ? parseNightRetirement(json(night), fingerprint, allowed) : [])
      if (outing) for (const path of parseNightRetirement(json(outing), fingerprint, allowed)) retired.add(path)
      return retired
    })()
    this.detachment = { fingerprint, night: night ?? undefined, outing: outing ?? undefined, proof }
    void proof.catch(() => { if (this.detachment?.proof === proof) this.detachment = undefined })
    return proof
  }

  private current() {
    if (!this.cached || this.cached.until <= this.now()) {
      const read = this.open()
      this.cached = { until: this.now() + 5000, read }
      void read.catch(() => { if (this.cached?.read === read) this.cached = undefined })
    }
    return this.cached.read
  }

  private async verified(file: TierFile): Promise<Uint8Array | null> {
    const stored = await this.source?.read(file.path) ?? null
    if (!stored) return null
    if (!match(stored, file)) throw new Error('The stored regional file differs from the promoted digest.')
    return stored
  }

  private async openSnapshot(ref: RetainedEdition) {
    const raw = await this.verified(ref)
    if (!raw) throw new Error('A retained Farm edition is missing.')
    const release = parseTierRelease(json(raw))
    if (release.family !== this.family || release.roster.sha256 !== ref.edition || !acceptsTierBuild(release, this.build)) {
      throw new Error('The retained Farm edition does not match its release.')
    }
    return { raw, release, files: new Map(tierFiles(release).map(entry => [entry.path, entry])), splashes: new Set(release.splashHashes) }
  }

  private snapshot(ref: RetainedEdition) {
    const saved = this.snapshots.get(ref.path)
    if (saved) return saved
    const read = this.openSnapshot(ref)
    this.snapshots.set(ref.path, read)
    void read.catch(() => this.snapshots.delete(ref.path))
    return read
  }

  read = async (path: string): Promise<Uint8Array | null> => {
    if (path !== TIER_POINTER && path !== DERIVED_VISUALS_FILE && !DERIVED_NEUTRAL_PATH.test(path) && !isTierPath(path)) return null
    const current = await this.current()
    if (!current) return null
    if (path === TIER_POINTER) return current.raw
    if (path === DERIVED_VISUALS_FILE) return current.derived?.raw ?? null
    if (DERIVED_NEUTRAL_PATH.test(path)) {
      const file = current.derived?.neutral?.get(path)
      return file ? this.verified(file) : null
    }
    if (current.detached.has(path)) return null
    const file = current.files.get(path)
    if (file) return this.verified(file)
    const retained = current.release.retained ?? []
    if (path.startsWith('editions/')) {
      const ref = retained.find(entry => entry.path === path)
      return ref ? (await this.snapshot(ref)).raw : null
    }
    for (const ref of retained) {
      const file = (await this.snapshot(ref)).files.get(path)
      if (file) return this.verified(file)
    }
    return null
  }

  async readMaster(path: string, fallback: FileSource): Promise<Uint8Array | null> {
    if (!this.enabled) return fallback.read(path)
    const current = await this.current()
    if (!current) return null
    const manifest = `manifests/v1/${current.version}.json`
    if (path === 'channels/v1/latest.json') return encoded({
      channel: 'latest', schemaMajor: 1, version: current.version, manifest, updatedAt: current.createdAt,
    })
    if (path === manifest) return current.master
    const next = path.startsWith('files/') ? current.masterFiles.get(path.slice(6)) : undefined
    return next && !current.detached.has(next.path) ? this.verified(next) : null
  }

  async standardSplashAllowed(hash: string): Promise<boolean> {
    if (!this.enabled) return true
    const current = await this.current()
    if (current?.detached.has('master/object.' + hash + '.webp') || current?.detached.has('master/object.' + hash + '.png') ||
      current?.detached.has('master/plate.' + hash + '.png')) return false
    if (current?.release.splashHashes.includes(hash)) return true
    for (const ref of current?.release.retained ?? []) {
      if ((await this.snapshot(ref)).splashes.has(hash)) return true
    }
    return false
  }
}

export function regionalContent(env: NodeJS.ProcessEnv = process.env, cwd = process.cwd(), family?: 'official'): RegionalContent {
  const built = env.BUILD_ID ?? 'development'
  if (env.REGIONAL_RELEASE_ENABLED === '1' && env.STORY_BUCKET) {
    const bucket = new BucketFileSource(env.STORY_BUCKET)
    return new RegionalContent({ read: path => bucket.read('regional/' +
      (family === 'official' && path === TIER_POINTER ? OFFICIAL_VALLEY_POINTER : path)) }, built, Date.now, family)
  }
  const dir = family === 'official' ? env.OFFICIAL_VALLEY_RELEASE_DIR : env.REGIONAL_RELEASE_DIR
  return new RegionalContent(dir ? new DirectoryFileSource(resolve(cwd, dir)) : null, built, Date.now, family)
}

export const REGIONAL_CONTENT = regionalContent()
export const OFFICIAL_VALLEY_CONTENT = regionalContent(process.env, process.cwd(), 'official')
export const regionalContentModule = (family?: 'official') => PrivatePackModule.forRoot({
  route: family === 'official' ? 'region-official' : 'region', source: family === 'official' ? OFFICIAL_VALLEY_CONTENT : REGIONAL_CONTENT, allow: [TIER_POINTER, DERIVED_VISUALS_FILE, /(?:roster|story|master)\/[a-z0-9-]+\.[a-f0-9]{8,64}\.(?:json|webp|png)/,
    /editions\/snapshot\.[a-f0-9]{64}\.json/],
})
