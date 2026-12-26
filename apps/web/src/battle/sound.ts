// The names in docs/rpg/definition.md (HR34), through the shell's own sound. Sound is parked, so nothing plays and every moment
// has to read without it. When the shell's switch turns it on, these play with nothing changed here.
import type { Sound } from '@luismlorenzana/uma-engine/react'

export type SoundName =
  | 'city.returns' | 'lantern.hit' | 'lantern.out' | 'lantern.shine' | 'lantern.rekindle' | 'lantern.draw-in'
  | 'turn.hers' | 'turn.pick' | 'turn.confirm' | 'turn.no' | 'hit.blade' | 'hit.shot' | 'hit.spell' | 'hit.weak' | 'hit.dull' | `cast.${string}` | 'kindle' | 'pass'
  | `dazzle.${1 | 2 | 3 | 4 | 5}` | 'foe.windup' | 'foe.blow' | 'foe.small' | 'foe.shut' | 'foe.home' | 'hurt' | 'hurt.dazzled' | 'guttered' | 'guard.up' | 'guard.hit' | 'heal' | 'lift' | 'drop' | 'trouble' | 'opening'
  | 'colour.full' | 'colour.go' | 'bloom.ready' | 'bloom.full' | 'bloom.duo' | 'mask.crack' | 'offer' | 'offer.taken' | 'offer.refused' | 'freed' | 'won' | 'lost' | 'again'
export type MusicName = 'fight' | 'boss' | 'win' | 'bloom'
export interface HollowSound {
  play(name: SoundName): void
  /** `layers` is how many of its layers are heard: one more joins with each link of a chain. */
  music(name: MusicName | null, layers?: number): void
}

const LAYERS: Partial<Record<MusicName, readonly string[]>> = { fight: ['drums', 'chords', 'tune', 'voice'], boss: ['mask-1', 'mask-2', 'mask-3'] }
export const hollowSound = (sound: Sound): HollowSound => ({
  play: (name) => sound.play(`effect/${name}`),
  music: (name, layers = 1) => sound.music(name ? `music/${name}` : undefined, name ? LAYERS[name]?.slice(0, Math.max(1, layers)) : undefined),
})
export const SILENT: HollowSound = { play: () => undefined, music: () => undefined }
