import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, expect, it, vi } from 'vitest'
import { ActorLayer } from './ActorLayer'
import { acquireWalkingArt } from './character-art'

vi.mock('../master/album-art', () => ({ useSeasonToday: () => 'spring' }))
vi.mock('./character-art', () => ({ acquireWalkingArt: vi.fn() }))

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

it('projects walking feet and keyboard-capable targets together and resets a location with a missing atlas', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('CanvasRenderingContext2D', class {})
  let intersects: ((rows: { isIntersecting: boolean }[]) => void) | undefined
  vi.stubGlobal('IntersectionObserver', class {
    constructor(report: typeof intersects) { intersects = report }
    observe() {}
    disconnect() {}
  })
  const raf = new Map<number, FrameRequestCallback>()
  let stamp = 0
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => { raf.set(++stamp, callback); return stamp })
  vi.stubGlobal('cancelAnimationFrame', (id: number) => { raf.delete(id) })
  vi.spyOn(HTMLCanvasElement.prototype, 'clientWidth', 'get').mockReturnValue(200)
  vi.spyOn(HTMLCanvasElement.prototype, 'clientHeight', 'get').mockReturnValue(100)
  const drawImage = vi.fn()
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ drawImage, clearRect: vi.fn() } as unknown as CanvasRenderingContext2D)
  const release = vi.fn()
  const cell = { x: 0, y: 0 }
  const pose = { front: cell, back: cell, left: cell, right: cell }
  const walk = [{ ...cell, durationMs: 100 }]
  const art = { image: new Image(), sprite: { page: { path: 'fixture-atlas.webp', width: 8, height: 8 },
    cell: { width: 8, height: 8 }, foot: { x: 4, y: 7 }, standing: pose,
    walking: { front: walk, back: walk, left: walk, right: walk } } }
  vi.mocked(acquireWalkingArt).mockImplementation((id, _outfit, _season, consumer) => ({
    ready: Promise.resolve(id === 'worker' && consumer === 'town' ? art : null), release,
  }))
  const host = document.createElement('div')
  const root = createRoot(host)
  const activate = vi.fn()
  const render = async (consumer: string) => {
    await act(async () => root.render(<ActorLayer key={consumer} consumer={consumer} outfit="spring" oneWay onActivate={activate}
      height={40} actors={[
        { id: 'worker', name: 'Worker', anchor: consumer + '-gate', start: [.2, .64], stop: [.42, .72] },
        { id: 'guest', name: 'Guest', anchor: consumer + '-bench', start: [.7, .8], stop: [.7, .8] },
      ]} />))
  }
  const paint = (time: number) => {
    const tasks = [...raf.entries()]
    raf.clear()
    for (const [, draw] of tasks) draw(time)
  }
  const block = () => host.querySelector<HTMLButtonElement>('[data-calendar-actor="worker"]')!
  try {
    await render('town')
    expect(acquireWalkingArt).not.toHaveBeenCalled()
    await act(async () => { intersects?.([{ isIntersecting: true }]); await vi.dynamicImportSettled() })
    paint(0)
    paint(80)
    expect(block().dataset.calendarSprite).toBe('ready')
    const feetX = parseFloat(block().style.left) * 2
    const feetY = parseFloat(block().style.top)
    expect(drawImage.mock.calls.at(-1)?.slice(5, 7)).toEqual([Math.round(feetX - 20), Math.round(feetY - 35)])
    expect(block().style.zIndex).toBe(String(1 + Math.round(feetY)))
    block().click()
    expect(activate).toHaveBeenLastCalledWith('worker')
    await render('pond')
    expect(release).toHaveBeenCalledTimes(2)
    await act(async () => { intersects?.([{ isIntersecting: true }]) })
    expect(block().dataset.calendarSprite).toBeUndefined()
    expect(block().dataset.calendarAnchor).toBe('pond-gate')
    block().click()
    expect(activate).toHaveBeenLastCalledWith('worker')
    await render('town')
    await act(async () => { intersects?.([{ isIntersecting: true }]); await vi.dynamicImportSettled() })
    paint(0)
    expect(block().dataset.calendarSprite).toBe('ready')
    expect(block().dataset.calendarAnchor).toBe('town-gate')
  } finally {
    await act(async () => root.unmount())
  }
})
