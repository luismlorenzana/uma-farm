// Made-up sounds for the Hollow, by the names in docs/rpg/definition.md (HR34), until Stand-in Art's land. Everything is
// played by the phone itself: no files. Chimes are D minor pentatonic and so is the music, so they always fit together.
export type SoundName =
  | 'city.fades' | 'city.returns' | 'lantern.raise' | 'lantern.lower' | 'lantern.hit' | 'lantern.out' | 'map.step' | 'map.find' | 'map.noticed'
  | 'turn.hers' | 'turn.pick' | 'turn.confirm' | 'turn.no' | 'hit.blade' | 'hit.weak' | 'hit.dull' | 'cast' | 'kindle'
  | 'dazzle.1' | 'dazzle.2' | 'dazzle.3' | 'dazzle.4' | 'dazzle.5' | 'foe.windup' | 'foe.blow' | 'foe.small' | 'foe.shut' | 'foe.home' | 'hurt' | 'hurt.dazzled' | 'guttered' | 'won' | 'lost' | 'again'
  | 'pass' | 'guard.up' | 'guard.hit' | 'heal' | 'lift' | 'trouble' | 'opening' | 'lantern.shine' | 'lantern.rekindle' | 'lantern.draw-in' | 'bloom.ready' | 'bloom.full'
export type MusicName = 'music.street' | 'music.fight' | 'music.win' | 'music.bloom'

/** The one switch, on the dev page. Off for now (the owner, 21 December 2026): every moment has to read without it. The shell
 * decides for itself, with `hasSound` on the host; the mute button only shows when that's true. */
export const SOUND: boolean = false
export interface HollowSound { play(name: SoundName): void; music(name: MusicName | null): void; layers(count: number): void; mute(on: boolean): void; close(): void }

export const SILENT: HollowSound = { play: () => undefined, music: () => undefined, layers: () => undefined, mute: () => undefined, close: () => undefined }

const CHIME = [587, 698, 784, 880, 1175]
const note = (n: number) => 440 * 2 ** ((n - 69) / 12)
/** Sixteen bars of the tune, as MIDI notes by the half-beat. 0 is a rest. Dm, Bb, F, C. */
const TUNE = [74, 0, 77, 81, 0, 79, 77, 0, 74, 0, 70, 74, 0, 77, 74, 0, 72, 0, 77, 81, 0, 84, 81, 0, 79, 0, 76, 72, 0, 74, 76, 0,
  74, 0, 77, 81, 0, 79, 86, 0, 84, 0, 82, 81, 0, 77, 74, 0, 77, 0, 81, 84, 0, 81, 79, 77, 76, 0, 79, 76, 0, 72, 74, 0]
const CHORDS = [[50, 57, 62, 65], [46, 53, 58, 62], [41, 53, 57, 60], [48, 52, 55, 60]]

export function createHollowSound(): HollowSound {
  let context: AudioContext | undefined, effects: GainNode, band: GainNode, noise: AudioBuffer
  let muted = false, closed = false, song: MusicName | null = null, beat = 0, next = 0, timer = 0, playing = 1
  const lines: GainNode[] = []

  /** Phones only let sound start on a touch. */
  const wake = () => {
    if (closed) return
    if (!context) {
      try { context = new AudioContext() } catch { closed = true; return }
      const out = context.createDynamicsCompressor(); out.connect(context.destination)
      effects = context.createGain(); band = context.createGain(); effects.gain.value = 0.9; band.gain.value = 0.5
      effects.connect(out); band.connect(out)
      for (let i = 0; i < 4; i++) { const line = context.createGain(); line.gain.value = i < playing ? 1 : 0; line.connect(band); lines.push(line) }
      noise = context.createBuffer(1, context.sampleRate, context.sampleRate)
      const data = noise.getChannelData(0); for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
      volume()
      if (song) { const now = song; song = null; music(now) }
    }
    if (context.state === 'suspended' && document.visibilityState === 'visible') void context.resume()
  }
  const sleep = () => { if (context) void (document.visibilityState === 'hidden' ? context.suspend() : context.resume()) }
  document.addEventListener('pointerdown', wake, true); document.addEventListener('keydown', wake, true); document.addEventListener('visibilitychange', sleep)
  const volume = () => { if (context) { effects.gain.setTargetAtTime(muted ? 0 : 0.9, context.currentTime, 0.02); band.gain.setTargetAtTime(muted ? 0 : 0.5, context.currentTime, 0.05) } }

  type Tone = { hz: number; to?: number; at?: number; long: number; loud: number; shape?: OscillatorType; soft?: number; into?: AudioNode }
  const tone = ({ hz, to, at = 0, long, loud, shape = 'sine', soft = 0.004, into }: Tone) => {
    const start = context!.currentTime + at, source = context!.createOscillator(), gain = context!.createGain()
    source.type = shape; source.frequency.setValueAtTime(hz, start); if (to) source.frequency.exponentialRampToValueAtTime(to, start + long)
    gain.gain.setValueAtTime(0.0001, start); gain.gain.linearRampToValueAtTime(loud, start + soft); gain.gain.exponentialRampToValueAtTime(0.0001, start + long)
    source.connect(gain); gain.connect(into ?? effects); source.start(start); source.stop(start + long + 0.03)
  }
  type Rush = { from: number; to: number; at?: number; long: number; loud: number; kind?: BiquadFilterType; q?: number; soft?: number; into?: AudioNode }
  const rush = ({ from, to, at = 0, long, loud, kind = 'bandpass', q = 1, soft = 0.003, into }: Rush) => {
    const start = context!.currentTime + at, source = context!.createBufferSource(), filter = context!.createBiquadFilter(), gain = context!.createGain()
    source.buffer = noise; source.loop = true; filter.type = kind; filter.Q.value = q
    filter.frequency.setValueAtTime(from, start); filter.frequency.exponentialRampToValueAtTime(to, start + long)
    gain.gain.setValueAtTime(0.0001, start); gain.gain.linearRampToValueAtTime(loud, start + soft); gain.gain.exponentialRampToValueAtTime(0.0001, start + long)
    source.connect(filter); filter.connect(gain); gain.connect(into ?? effects); source.start(start, Math.random() * 0.5); source.stop(start + long + 0.03)
  }
  const glass = (hz: number, loud = 0.3, at = 0) => { for (const [times, much, long] of [[1, 1, 0.9], [2.76, 0.35, 0.45], [5.4, 0.16, 0.22]] as const) tone({ hz: hz * times, at, long, loud: loud * much }) }
  const thud = (hz: number, loud = 0.7, long = 0.22) => { tone({ hz, to: hz * 0.35, long, loud, shape: 'triangle' }); rush({ from: 900, to: 160, long: long * 0.7, loud: loud * 0.6, kind: 'lowpass' }) }

  const SOUNDS: Record<SoundName, () => void> = {
    'city.fades': () => { tone({ hz: 520, to: 60, long: 1.1, loud: 0.16, shape: 'sawtooth' }); rush({ from: 3000, to: 90, long: 1.3, loud: 0.3 }) },
    'city.returns': () => { rush({ from: 200, to: 3600, long: 1.2, loud: 0.16, soft: 0.6 }); CHIME.forEach((hz, i) => glass(hz, 0.13, 0.2 + i * 0.09)) },
    'lantern.raise': () => { rush({ from: 400, to: 1900, long: 0.32, loud: 0.3 }); tone({ hz: 294, to: 440, long: 0.4, loud: 0.12, soft: 0.05 }) },
    'lantern.lower': () => { rush({ from: 1500, to: 300, long: 0.26, loud: 0.22 }); tone({ hz: 392, to: 262, long: 0.28, loud: 0.09, soft: 0.03 }) },
    'lantern.hit': () => { thud(170, 0.5); for (const hz of [1900, 2650, 3300]) tone({ hz, to: hz * 0.8, long: 0.28, loud: 0.09, shape: 'square' }) },
    'lantern.out': () => { rush({ from: 1300, to: 70, long: 1.2, loud: 0.4 }); tone({ hz: 220, to: 55, long: 1.3, loud: 0.3, shape: 'triangle' }) },
    'map.step': () => { rush({ from: 900, to: 220, long: 0.08, loud: 0.4, kind: 'lowpass' }); tone({ hz: 130, to: 70, long: 0.06, loud: 0.12 }) },
    'map.find': () => { glass(880, 0.2); glass(1175, 0.2, 0.09) },
    'map.noticed': () => { tone({ hz: 440, to: 990, long: 0.2, loud: 0.24, shape: 'square' }); thud(110, 0.5, 0.4) },
    'turn.hers': () => { glass(587, 0.1); tone({ hz: 294, long: 0.18, loud: 0.09, shape: 'triangle' }) },
    'turn.pick': () => tone({ hz: 660, to: 760, long: 0.06, loud: 0.13, shape: 'triangle' }),
    'turn.confirm': () => { tone({ hz: 523, long: 0.07, loud: 0.13, shape: 'triangle' }); tone({ hz: 784, at: 0.045, long: 0.1, loud: 0.13, shape: 'triangle' }) },
    'turn.no': () => tone({ hz: 180, to: 130, long: 0.14, loud: 0.2, shape: 'square' }),
    'hit.blade': () => { rush({ from: 5200, to: 900, long: 0.11, loud: 0.5 }); thud(210, 0.55, 0.16) },
    'hit.weak': () => { rush({ from: 7000, to: 1200, long: 0.2, loud: 0.5 }); thud(150, 0.8, 0.26); glass(1175, 0.24); glass(1760, 0.14, 0.02) },
    'hit.dull': () => { thud(120, 0.5, 0.18); rush({ from: 2400, to: 700, long: 0.12, loud: 0.25 }) },
    cast: () => { rush({ from: 700, to: 4200, long: 0.24, loud: 0.26, soft: 0.1 }); tone({ hz: 392, to: 784, long: 0.24, loud: 0.1, soft: 0.05 }) },
    kindle: () => { rush({ from: 1800, to: 5200, long: 0.34, loud: 0.28, soft: 0.02 }); tone({ hz: 440, to: 880, at: 0.05, long: 0.22, loud: 0.12, shape: 'triangle' }) },
    'dazzle.1': () => dazzle(0), 'dazzle.2': () => dazzle(1), 'dazzle.3': () => dazzle(2), 'dazzle.4': () => dazzle(3), 'dazzle.5': () => dazzle(4),
    // A creak that climbs, so you hear the blow coming without looking.
    'foe.windup': () => { for (let i = 0; i < 7; i++) tone({ hz: 95 + i * 17, to: 120 + i * 21, at: i * 0.075, long: 0.09, loud: 0.34 + i * 0.03, shape: 'sawtooth' }); rush({ from: 250, to: 1200, long: 0.65, loud: 0.3, soft: 0.5, q: 5 }) },
    'foe.blow': () => { thud(85, 1, 0.55); rush({ from: 5000, to: 120, long: 0.5, loud: 0.7, kind: 'lowpass' }); for (const hz of [1500, 2300, 3100]) tone({ hz, to: hz * 0.6, at: 0.02, long: 0.5, loud: 0.09, shape: 'square' }) },
    'foe.small': () => { rush({ from: 900, to: 2600, long: 0.11, loud: 0.16 }); tone({ hz: 520, to: 340, long: 0.09, loud: 0.09, shape: 'square' }) },
    'foe.shut': () => { tone({ hz: 240, long: 0.05, loud: 0.2, shape: 'square' }); rush({ from: 3000, to: 1500, long: 0.05, loud: 0.3 }) },
    'foe.home': () => { [587, 698, 880, 1175, 1397].forEach((hz, i) => glass(hz, 0.15, i * 0.075)) },
    hurt: () => { thud(230, 0.6, 0.2); tone({ hz: 660, to: 300, long: 0.18, loud: 0.12, shape: 'triangle' }) },
    guttered: () => { tone({ hz: 440, to: 110, long: 0.9, loud: 0.22, shape: 'triangle' }); rush({ from: 1000, to: 80, long: 0.8, loud: 0.2 }) },
    'hurt.dazzled': () => { thud(180, 0.6, 0.3); tone({ hz: 520, to: 180, long: 0.4, loud: 0.16, shape: 'square' }) },
    pass: () => { rush({ from: 900, to: 5200, long: 0.28, loud: 0.3, soft: 0.12 }); glass(698, 0.14, 0.16); glass(1047, 0.1, 0.2) },
    'guard.up': () => { thud(120, 0.5, 0.16); tone({ hz: 294, long: 0.2, loud: 0.12, shape: 'triangle' }) },
    'guard.hit': () => { thud(140, 0.7, 0.2); for (const hz of [900, 1360]) tone({ hz, to: hz * 0.9, long: 0.24, loud: 0.12, shape: 'triangle' }) },
    heal: () => [587, 698, 880, 1175].forEach((hz, i) => tone({ hz, at: i * 0.06, long: 0.5, loud: 0.11, soft: 0.02 })),
    lift: () => { tone({ hz: 440, to: 880, long: 0.3, loud: 0.13, shape: 'triangle' }); glass(1175, 0.12, 0.22) },
    trouble: () => { tone({ hz: 330, to: 233, long: 0.32, loud: 0.17, shape: 'sawtooth' }); rush({ from: 1400, to: 400, long: 0.3, loud: 0.16, q: 4 }) },
    opening: () => { rush({ from: 1500, to: 6000, long: 0.12, loud: 0.4 }); glass(880, 0.24) },
    'lantern.shine': () => { tone({ hz: 1320, long: 0.04, loud: 0.2, shape: 'square' }); glass(784, 0.26, 0.05); glass(1175, 0.2, 0.12) },
    'lantern.rekindle': () => { rush({ from: 300, to: 4200, long: 0.6, loud: 0.36, soft: 0.35 }); [294, 440, 587, 880].forEach((hz, i) => tone({ hz, at: 0.1 + i * 0.09, long: 0.6, loud: 0.12, shape: 'triangle' })) },
    'lantern.draw-in': () => { rush({ from: 1800, to: 240, long: 0.3, loud: 0.26 }); tone({ hz: 330, to: 220, long: 0.35, loud: 0.12, soft: 0.03 }) },
    // One held note, and nothing else, until you choose.
    'bloom.ready': () => { for (const hz of [294, 440, 587, 880]) tone({ hz, long: 2.4, loud: 0.1, shape: 'triangle', soft: 0.25 }); glass(1175, 0.2) },
    'bloom.full': () => { thud(70, 1, 0.7); rush({ from: 9000, to: 300, long: 0.9, loud: 0.65 }); CHIME.forEach((hz, i) => { glass(hz, 0.24, i * 0.035); glass(hz * 2, 0.12, 0.1 + i * 0.05) }) },
    won: () => { [[62, 0], [65, 0.13], [69, 0.26], [74, 0.39], [77, 0.39], [81, 0.39]].forEach(([n, at]) => { tone({ hz: note(n!), at, long: 1.6, loud: 0.13, shape: 'triangle', soft: 0.01 }); glass(note(n! + 12), 0.08, at) }) },
    lost: () => [69, 65, 62, 57].forEach((n, i) => tone({ hz: note(n), at: i * 0.2, long: 0.9, loud: 0.15, shape: 'triangle', soft: 0.02 })),
    again: () => { rush({ from: 300, to: 3000, long: 0.4, loud: 0.25, soft: 0.3 }); glass(587, 0.16, 0.3) },
  }
  /** One chime, a note higher for each foe in the same turn. The fifth resolves the tune. */
  const dazzle = (n: number) => { glass(CHIME[n]!, 0.42); glass(CHIME[n]! * 1.5, 0.18, 0.05); if (n === 4) glass(CHIME[4]! * 2, 0.2, 0.1); thud(95, 0.55, 0.3) }

  // ── the music: a look-ahead clock, half a beat at a time ──
  const tick = () => {
    if (!context || !song || context.state !== 'running') return
    const step = 60 / (song === 'music.fight' ? 138 : song === 'music.win' ? 104 : 76) / 2
    if (next < context.currentTime) next = context.currentTime + 0.05
    while (next < context.currentTime + 0.2) { bar(next - context.currentTime, beat, step); beat = (beat + 1) % 64; next += step }
  }
  const bar = (at: number, i: number, step: number) => {
    const chord = CHORDS[Math.floor(i / 8) % 4]!, tune = TUNE[i]!, fast = song === 'music.fight'
    const box = (n: number, loud: number, into: AudioNode) => { tone({ hz: note(n), at, long: fast ? 0.4 : 1.4, loud, into }); tone({ hz: note(n) * 3, at, long: 0.16, loud: loud * 0.18, into }) }
    if (!fast) {
      if (tune) box(tune, 0.2, lines[0]!)
      if (i % 8 === 0) for (const n of chord) tone({ hz: note(n), at, long: step * 8, loud: 0.05, shape: 'triangle', soft: 0.3, into: lines[0]! })
      if (i % 4 === 0) rush({ from: 140, to: 60, at, long: 0.16, loud: 0.28, kind: 'lowpass', into: lines[0]! })
      if (song === 'music.win' && i % 2) rush({ from: 7000, to: 5000, at, long: 0.05, loud: 0.05, kind: 'highpass', into: lines[0]! })
      // The second layer: somebody's warm chords while the lantern's up.
      if (i % 2 === 0) tone({ hz: note(chord[1 + (i / 2) % 3]! + 12), at, long: 0.5, loud: 0.07, shape: 'triangle', into: lines[1]! })
      return
    }
    if (i % 2 === 0) tone({ hz: 130, to: 44, at, long: 0.17, loud: i % 4 ? 0.18 : 0.62, into: lines[0]! })
    if (i % 8 === 4) rush({ from: 2600, to: 1000, at, long: 0.14, loud: 0.34, into: lines[0]! })
    rush({ from: 9000, to: 7000, at, long: i % 2 ? 0.07 : 0.03, loud: i % 2 ? 0.09 : 0.05, kind: 'highpass', into: lines[0]! })
    tone({ hz: note(chord[0]! - (i % 4 === 3 ? -12 : 0)), at, long: step * 0.95, loud: 0.26, shape: 'sawtooth', into: lines[0]! })
    if (i % 4 === 1 || i % 4 === 2) for (const n of chord.slice(1)) tone({ hz: note(n + 12), at, long: 0.13, loud: 0.07, shape: 'square', into: lines[1]! })
    if (tune) { box(tune, 0.24, lines[2]!); tone({ hz: note(tune - 12), at, long: step * 1.8, loud: 0.08, shape: 'sawtooth', soft: 0.02, into: lines[2]! }) }
    if (tune && i % 4 === 0) for (const off of [-4, 4]) tone({ hz: note(tune) * 2 ** (off / 1200), at, long: step * 4, loud: 0.09, soft: 0.09, into: lines[3]! })
  }
  const music = (name: MusicName | null) => {
    if (name === song) return
    song = name; beat = 0; next = 0
    if (name && !timer) timer = window.setInterval(tick, 60)
    if (!name) { clearInterval(timer); timer = 0 }
  }
  return {
    play(name) { wake(); if (context?.state === 'running' && !muted) SOUNDS[name]() },
    music(name) {
      if (name !== 'music.bloom') return music(name)
      music(null); wake()
      if (context?.state === 'running' && !muted) [[62, 0], [65, 0.5], [69, 1], [74, 1.5]].forEach(([n, at]) => { for (const off of [0, 12, 24]) tone({ hz: note(n! + off), at, long: 2.6, loud: 0.13, shape: 'triangle', soft: 0.02 }); glass(note(n! + 24), 0.15, at) })
    },
    layers(count) { playing = count; if (context) lines.forEach((line, i) => line.gain.setTargetAtTime(i < count ? 1 : 0, context!.currentTime, 0.12)) },
    mute(on) { muted = on; volume() },
    close() {
      closed = true; music(null)
      document.removeEventListener('pointerdown', wake, true); document.removeEventListener('keydown', wake, true); document.removeEventListener('visibilitychange', sleep)
      void context?.close().catch(() => undefined)
    },
  }
}
