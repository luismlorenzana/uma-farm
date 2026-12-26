// The Hollow inside the game: the battle's screens ask for a host (`rpg/host.tsx`), and this gives them the shell's save,
// settings and frame. The rules stay in `@farm/rules/battle`, and the screens in `rpg/`.
import * as rpg from '@farm/rules/battle'
import { refuse, type Module } from '@luismlorenzana/uma-engine'
import { useFrame, useNext, type Extension } from '@luismlorenzana/uma-engine/react'
import { useCallback, useEffect, useMemo, type ComponentType, type ReactNode } from 'react'
import { HostProvider, type Host } from '../rpg/host'
import { createHollowSound, SILENT } from '../rpg/sound'

/** The Hollow's slice of the save. A fight left in the middle is still there tomorrow. */
export const hollowRules: Module<rpg.RpgState, rpg.RpgCommand> = {
  id: 'rpg',
  version: 1,
  start: () => rpg.startRpg(),
  apply(state, command) {
    try { return { state: rpg.applyRpg(state, command) } } catch (error) {
      if (error instanceof rpg.Refusal) return refuse(error.message)
      throw error
    }
  },
}

function HollowHost({ children }: { children: ReactNode }) {
  const { session, state, settings, set, send, hasSound, person } = useNext(), { turned } = useFrame()
  const sound = useMemo(() => (hasSound ? createHollowSound() : SILENT), [hasSound])
  useEffect(() => () => sound.close(), [sound])
  useEffect(() => sound.mute(settings.muted), [sound, settings.muted])
  const mine = state<rpg.RpgState>('rpg')
  // The Hollow finds people through this, so it stays the same function while a fight goes on.
  const name = useCallback((id: string) => { const her = person(id); return her && (her.short ?? her.name) }, [person])
  // `tonight` isn't given yet: Life has each Heroine's bond, and until it's passed on nobody has one down there.
  const host = useMemo<Host>(() => ({
    state: mine ?? rpg.startRpg(), sound, hasSound, turned, muted: settings.muted, still: settings.still,
    mute: (muted) => set({ muted }),
    name,
    send(command) {
      const reply = send(command)
      // The state as it is now, not as it was when this screen was drawn.
      return reply.ok ? { ok: true, state: session.view().save!.state.rpg as rpg.RpgState } : { ok: false, why: reply.reason }
    },
  }), [mine, sound, hasSound, turned, settings.muted, settings.still, set, send, session, name])
  return <HostProvider value={host}>{children}</HostProvider>
}

type Load<P> = () => Promise<{ default: ComponentType<P> }>
const hosted = <P extends object>(load: Load<P>): Load<P> => async () => {
  const { default: Screen } = await load()
  return { default: (props: P) => <HollowHost><Screen {...props} /></HollowHost> }
}

/** The battle's own extension, with its rules in the save and a host around each screen. */
export const withHollow = (extension: Extension): Extension => ({
  ...extension,
  module: hollowRules,
  ...(extension.screens && { screens: extension.screens.map((screen) => ({ ...screen, load: hosted(screen.load) })) }),
  ...(extension.battle && { battle: { fights: { opening: 'first' }, ...extension.battle, load: hosted(extension.battle.load) } }),
})
