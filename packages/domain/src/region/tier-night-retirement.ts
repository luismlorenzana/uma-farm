import { CONTENT_SHA } from './tier'
import type { TierFile } from './tier-release'

export function nightRetirementPath(activeSha256: string): string {
  if (!CONTENT_SHA.test(activeSha256)) throw new Error('Expected the Valley pointer SHA-256.')
  return 'master/night-retired.' + activeSha256 + '.json'
}

export function outingRetirementPath(activeSha256: string): string {
  if (!CONTENT_SHA.test(activeSha256)) throw new Error('Expected the Valley pointer SHA-256.')
  return 'master/outing-retired.' + activeSha256 + '.json'
}

/** The sidecar changes media reachability while preserving the release's original fingerprints. */
export function parseNightRetirement(raw: unknown, activeSha256: string, published: ReadonlyMap<string, TierFile>): ReadonlySet<string> {
  const row = (raw ?? {}) as { version?: unknown; activeSha256?: unknown; files?: unknown }
  if (row.version !== 1 || row.activeSha256 !== activeSha256 || !Array.isArray(row.files) || !row.files.length || row.files.length > 30000) {
    throw new Error('Invalid Valley art detachment.')
  }
  const retired = new Set<string>()
  for (const value of row.files) {
    const entry = (value ?? {}) as Partial<TierFile>
    const expected = typeof entry.path === 'string' ? published.get(entry.path) : undefined
    if (!expected || !/^master\/object\.[a-f0-9]{64}\.(?:webp|png)$/.test(expected.path) ||
        expected.sha256 !== entry.sha256 || expected.bytes !== entry.bytes || retired.has(expected.path)) {
      throw new Error('A detached art object is not in the verified Valley scope.')
    }
    retired.add(expected.path)
  }
  return retired
}
