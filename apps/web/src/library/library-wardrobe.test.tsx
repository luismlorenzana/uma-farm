import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

const fixture = vi.hoisted(() => ({
  plates: new Map(),
  pack: vi.fn(async (_path: string, _file: unknown) => new Uint8Array([1, 2, 3])),
}))
vi.mock('../content/client', () => ({ CONTENT: { pack: fixture.pack } }))
vi.mock('../master/master', () => ({ useMaster: () => ({ status: 'ready', view: { plates: fixture.plates } }) }))
vi.mock('../master/album-art', () => ({ useSeasonToday: () => 'summer' }))
vi.mock('../dialogue/Avatar', () => ({ Avatar: () => <span>Profile fallback</span> }))

const { LibraryWardrobe } = await import('./LibraryWardrobe')
const file = (character: string) => ({ path: 'master/plate.' + character.repeat(64) + '.png', sha256: character.repeat(64), bytes: 3 })
let root: Root, host: HTMLDivElement
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('URL', { ...URL, createObjectURL: vi.fn(() => 'blob:invented'), revokeObjectURL: vi.fn() })
  fixture.plates.clear()
  fixture.pack.mockClear()
  host = document.body.appendChild(document.createElement('div'))
  root = createRoot(host)
})
afterEach(async () => {
  await act(async () => root.unmount())
  host.remove()
  vi.unstubAllGlobals()
})

it('opens the seasonal plate, selects an exact alternative, and falls back on unavailable media', async () => {
  const summer = file('a'), night = file('b')
  fixture.plates.set('9910', new Map([['summer', summer], ['pajamas', night]]))
  await act(async () => root.render(<LibraryWardrobe id="9910" name="Fixture resident" />))
  const picker = host.querySelector('select')!
  expect(picker.value).toBe('summer')
  expect(host.querySelector('img')?.alt).toBe('Fixture resident · Summer')
  expect(fixture.pack).toHaveBeenCalledWith('regional/' + summer.path, { ...summer, path: 'regional/' + summer.path })
  fixture.pack.mockRejectedValueOnce(new Error('Unavailable'))
  await act(async () => {
    picker.value = 'pajamas'
    picker.dispatchEvent(new Event('change', { bubbles: true }))
  })
  expect(fixture.pack).toHaveBeenLastCalledWith('regional/' + night.path, { ...night, path: 'regional/' + night.path })
  expect(host.textContent).toContain('Profile fallback')
  await act(async () => root.render(<LibraryWardrobe id="9911" name="Earlier resident" />))
  expect(host.querySelector('select')).toBeNull()
  expect(fixture.pack).toHaveBeenCalledTimes(2)
})
