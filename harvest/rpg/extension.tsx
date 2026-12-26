// How the shell finds the Hollow. The battle's screens ask for a host (`host.tsx`), and this gives them the shell's save,
// settings and frame. It moves to `apps/web/src/battle/extension.tsx` with the screens, and nothing else has to change:
// `settings.ts` looks for that file.
import * as rules from '@farm/rules/battle'
import { useFrame, useGame, type Extension, type StoryBattleProps } from '@luismlorenzana/uma-engine/react'
import { useCallback, useEffect, useMemo, type ReactNode } from 'react'
import { HostProvider, type Host } from './host'
import { createHollowSound, SILENT } from './sound'

function HollowHost({ children }: { children: ReactNode }) {
  const { session, state, settings, set, send, hasSound, person } = useGame(), { turned } = useFrame()
  const sound = useMemo(() => (hasSound ? createHollowSound() : SILENT), [hasSound])
  useEffect(() => () => sound.close(), [sound])
  useEffect(() => sound.mute(settings.muted), [sound, settings.muted])
  const mine = state<rules.RpgState>('rpg')
  // The Hollow finds people through this, so it stays the same function while a fight goes on.
  const name = useCallback((id: string) => { const her = person(id); return her && (her.short ?? her.name) }, [person])
  // `tonight` isn't given yet: Life has each Heroine's bond, and until it's passed on nobody has one down there.
  const host = useMemo<Host>(() => ({
    state: mine ?? rules.startRpg(), sound, hasSound, turned, muted: settings.muted, still: settings.still,
    mute: (muted) => set({ muted }),
    name,
    send(command) {
      const reply = send(command)
      // The state as it is now, not as it was when this screen was drawn.
      return reply.ok ? { ok: true, state: session.view().save!.state.rpg as rules.RpgState } : { ok: false, why: reply.reason }
    },
  }), [mine, sound, hasSound, turned, settings.muted, settings.still, set, send, session, name])
  return <HostProvider value={host}>{children}</HostProvider>
}

/** Nothing here loads until a scene opens a fight. A screen of its own, such as the streets, needs the same host around it. */
export default {
  id: 'rpg',
  module: rules.rpg,
  battle: {
    fights: { opening: 'first' },
    load: async () => {
      const { default: StoryBattle } = await import('./StoryBattle')
      return { default: (props: StoryBattleProps) => <HollowHost><StoryBattle {...props} /></HollowHost> }
    },
  },
} satisfies Extension
