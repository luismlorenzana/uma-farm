export const SPLASH_RETIREMENT_FILE = 'splash-retirement.json'
export const FARM_STANDARD_SPLASH_RETIREMENT_PATH = 'standard/' + SPLASH_RETIREMENT_FILE
const sha = /^[a-f0-9]{64}$/
const sourceKey = /^(?:art\/universes\/farm-life\/images|character-art\/uma-farm\/[a-z-]+\/(?:splash-art|duos)\/images)\/[a-z0-9._-]+\.png$/

export interface StandardSplashRetirement {
  valley: ReadonlySet<string>
  lanternwell: ReadonlySet<string>
  valleyMasters: ReadonlySet<string>
  lanternwellBooks: ReadonlySet<string>
  sourceDigests: ReadonlySet<string>
  sourceKeys: ReadonlySet<string>
}

function exactSet(value: unknown, format: RegExp): ReadonlySet<string> {
  if (!Array.isArray(value) || value.length > 30000 ||
      value.some(item => typeof item !== 'string' || !format.test(item)) || new Set(value).size !== value.length) {
    throw new Error('Invalid Farm splash retirement scope.')
  }
  return new Set(value)
}

export function parseStandardSplashRetirement(raw: unknown): StandardSplashRetirement {
  const row = (raw ?? {}) as Record<string, unknown>
  if (row.version !== 1 || row.kind !== 'farm-standard-splash-retirement') throw new Error('Invalid Farm splash retirement selection.')
  return { valley: exactSet(row.valley, sha), lanternwell: exactSet(row.lanternwell, sha),
    valleyMasters: exactSet(row.valleyMasters, sha), lanternwellBooks: exactSet(row.lanternwellBooks, sha),
    sourceDigests: exactSet(row.sourceDigests, sha), sourceKeys: exactSet(row.sourceKeys, sourceKey) }
}

export function usesRetiredSplash(policy: StandardSplashRetirement, mode: 'valley' | 'lanternwell',
  file: { sha256: string; path?: string; sourceSha256?: string; sourceKey?: string }): boolean {
  return policy[mode].has(file.sha256) || policy.sourceDigests.has(file.sha256)
    || Boolean(file.sourceSha256 && policy.sourceDigests.has(file.sourceSha256))
    || Boolean(file.path && policy.sourceKeys.has(file.path))
    || Boolean(file.sourceKey && policy.sourceKeys.has(file.sourceKey))
}
