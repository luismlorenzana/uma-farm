import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, expect, it, vi } from 'vitest'
import { CONTENT } from '../content/client'
import { FullFramePortrait } from './calendar-presentation'

vi.mock('../content/client', () => ({ CONTENT: { pack: vi.fn() } }))

afterEach(() => vi.unstubAllGlobals())

it('uses one full crop across viewport boxes and discards an out-of-order speaker response', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  const pin = '1'.repeat(64), revision = '2'.repeat(64)
  const request = { release: pin, mode: 'valley' as const, actorId: '9900001', outfitId: 'spring', expressionId: 'smile', consumer: 'dialogue' }
  const rows = Array.from({ length: 4 }, (_, index) => {
    const sha256 = String(index + 3).repeat(64)
    return { path: 'asset.' + sha256 + '.webp', sha256, bytes: 2, width: 80, height: 90, sourceSha256: 'a'.repeat(64) }
  })
  const data = new TextEncoder().encode(JSON.stringify({
    version: 1, world: 'farm', revision, files: rows, looks: [], walking: [], splashes: [],
    portraits: rows.map((file, i) => ({ ...request, actorId: i === 3 ? '9900002' : request.actorId,
      expressionId: ['neutral', 'smile', 'worry', 'neutral'][i], path: file.path })),
  }))
  let first: ((value: Uint8Array) => void) | undefined
  vi.mocked(CONTENT.pack).mockImplementation(async path => {
    if (path.endsWith('.json')) return data
    if (path.endsWith(rows[1]!.path)) return new Promise(resolve => { first = resolve })
    return Uint8Array.of(1, 2)
  })
  let serial = 0
  vi.stubGlobal('URL', class extends URL {
    static override createObjectURL() { return 'blob:calendar-' + ++serial }
    static override revokeObjectURL() {}
  })
  vi.stubGlobal('Image', class { src = ''; naturalWidth = 80; naturalHeight = 90; async decode() {} })
  const host = document.createElement('div')
  const root = createRoot(host)
  const mount = async (actorId: string | null, expressionId: string, width: number, height: number) => {
    await act(async () => root.render(<div style={{ width, height }}>
      <FullFramePortrait label="Fixture speaker" fallback={actorId ? <span>Stand-in</span> : null}
        request={actorId ? { ...request, actorId, expressionId } : undefined} revision={revision} />
    </div>))
  }
  try {
    await mount('9900001', 'smile', 844, 390)
    expect(first).toBeDefined()
    await mount('9900002', 'smile', 667, 375)
    expect(host.querySelector('img')?.dataset.fullFrame).toContain('9900002')
    const latest = host.querySelector('img')?.src
    await act(async () => first?.(Uint8Array.of(1, 2)))
    expect(host.querySelectorAll('img')).toHaveLength(1)
    expect(host.querySelector('img')?.src).toBe(latest)
    await mount('9900001', 'worry', 844, 390)
    expect(host.querySelector('img')?.getAttribute('width')).toBe('80')
    expect(host.querySelector('img')?.getAttribute('height')).toBe('90')
    await mount('9900001', 'unpublished', 667, 375)
    expect(host.querySelector('img')?.dataset.fullFrame).toContain('unpublished')
    expect(host.querySelector('img')?.getAttribute('height')).toBe('90')
    const requests = vi.mocked(CONTENT.pack).mock.calls.length
    await mount(null, '', 667, 375)
    expect(host.querySelector('img')).toBeNull()
    expect(CONTENT.pack).toHaveBeenCalledTimes(requests)
  } finally {
    await act(async () => root.unmount())
  }
})
