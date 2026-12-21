import { afterEach, describe, expect, it, vi } from 'vitest'
import { HealthController } from './health.controller'
import { LANTERNWELL_CONTENT } from './story/lanternwell-content'
import { REGIONAL_CONTENT } from './story/regional-content'

describe('health', () => {
  afterEach(() => { delete process.env.BUILD_ID; vi.restoreAllMocks() })
  it('answers with the build', () => {
    process.env.BUILD_ID = 'abc123'
    expect(new HealthController().health()).toEqual({ ok: true, build: 'abc123' })
  })
  it('says local without a build id', () => expect(new HealthController().health().build).toBe('local'))
  it('requires a verified canonical book while legacy readiness stays independent', async () => {
    const canon = vi.spyOn(LANTERNWELL_CONTENT, 'ready').mockResolvedValue(true)
    vi.spyOn(LANTERNWELL_CONTENT, 'read').mockResolvedValue(null)
    const legacy = vi.spyOn(REGIONAL_CONTENT, 'ready').mockResolvedValue(false)
    expect((await new HealthController().ready()).ok).toBe(true)
    expect(legacy).not.toHaveBeenCalled()
    await expect(new HealthController().valleyReady()).rejects.toThrow('Farm release is unavailable')
    canon.mockResolvedValue(false)
    await expect(new HealthController().ready()).rejects.toThrow('Lanternwell release is unavailable')
  })
})
