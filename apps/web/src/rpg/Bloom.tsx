import { useEffect, useRef } from 'react'
import { CELL, drawHeroine, POSES } from './art/paper'
import type { Fighter } from './cast'
import { useHost } from './host'
import { WORDS } from './words'

const LENGTH = 4600
/** Her first Bloom: a window of her colour builds itself round her. It happens once in her life, so she gets the screen. */
export function Bloom({ who, onDone }: { who: Fighter; onDone: () => void }) {
  const { sound } = useHost(), canvas = useRef<HTMLCanvasElement>(null), done = useRef(onDone)
  done.current = onDone
  useEffect(() => {
    const g = canvas.current!.getContext('2d')!
    g.setTransform(1.6, 0, 0, 1.6, -(CELL.x - 125) * 1.6, -13); g.clearRect(0, 0, CELL.width, CELL.height); drawHeroine(g, who.look, POSES.bloom)
    sound.music('music.bloom')
    const timer = setTimeout(() => done.current(), LENGTH)
    return () => clearTimeout(timer)
  }, [who, sound])
  const { dress, dressDark, trim } = who.look
  return <button type="button" className="hw-bloom" aria-label={who.name + '. ' + WORDS.bloom.skip} onClick={onDone}>
    <svg viewBox="-422 -195 844 390" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {Array.from({ length: 16 }, (_, n) => {
        const a = n * Math.PI / 8 + 0.1, b = a + Math.PI / 8, at = (r: number, t: number) => `${(Math.cos(t) * r).toFixed(1)} ${(Math.sin(t) * r).toFixed(1)}`
        return <path key={n} style={{ animationDelay: 250 + (n * 7 % 16) * 55 + 'ms' }} d={`M${at(120, a)}L${at(720, a)}L${at(720, b)}L${at(120, b)}z`} fill={[dress, trim, dressDark, dress][n % 4]} />
      })}
      <circle r="150" fill="#f6f3ec" />
    </svg>
    <canvas ref={canvas} width="400" height="590" />
    <strong>{who.name}</strong>
  </button>
}
