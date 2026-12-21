import { parseDerivedVisuals, type DerivedVisuals } from '@farm/domain'
import { openContentCache } from './cache'

export async function loadDerivedVisuals(scope: DerivedVisuals['scope'], pin: string, load: () => Promise<unknown>) {
  const url = 'https://uma-kit.invalid/farm/derived-visuals/' + scope + '/' + pin
  const parse = (raw: unknown) => {
    if (!raw) return
    const visual = parseDerivedVisuals(raw, scope, pin)
    return visual.pins.has(pin) ? visual : undefined
  }
  try {
    const raw = await load()
    const visual = parse(raw)
    if (visual) void openContentCache().then(cache => cache?.put(url, Response.json(raw))).catch(() => undefined)
    return visual
  } catch (error) {
    const status = (error as { status?: number } | null)?.status
    if (status === 401 || status === 403 || status === 404) return
    try { return parse(await (await (await openContentCache())?.match(url))?.json()) } catch { return }
  }
}
