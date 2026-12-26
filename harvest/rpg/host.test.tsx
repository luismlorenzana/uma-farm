import * as rpg from '@farm/rules/battle'
import { act, createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { expect, it } from 'vitest'
import { fighterOf } from './cast'
import { HostProvider, useFighter, type Host } from './host'
import { SILENT } from './sound'

it('calls a Heroine by the name the game gives her, and never mixes up who she is', async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
  const box = document.createElement('div'), root = createRoot(box), names: Record<string, string> = { 'somebody-new': 'Clover' }
  const host: Host = { state: rpg.startRpg(), send: () => ({ ok: false, why: '' }), sound: SILENT, muted: true, mute: () => undefined, still: true, turned: false, name: id => names[id] }
  const Who = () => { const find = useFighter(); return ['somebody-new', 'stand-in-bryony', 'not-in-the-packs'].map(id => { const one = find(id); return `${one.id}: ${one.name}` }).join(', ') }
  await act(async () => root.render(createElement(HostProvider, { value: host }, createElement(Who))))
  expect(box.textContent).toBe('somebody-new: Clover, stand-in-bryony: Bryony, not-in-the-packs: Somebody')
  // The same Heroine is the same object, so nothing redraws her for no reason.
  expect(fighterOf('somebody-new', 'Clover')).toBe(fighterOf('somebody-new', 'Clover'))
  await act(async () => root.unmount())
})
