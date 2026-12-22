import { useEffect, useRef } from 'react'
import { CELL, drawHeroine, POSES } from './art/paper'
import type { Fighter } from './cast'

/** A window of coloured glass that builds itself round one Heroine, for her first Bloom and for whoever finishes a Full Bloom. */
export function Glass({ who, hues, title, fast }: { who: Fighter; hues: readonly string[]; title: string; fast?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const g = canvas.current?.getContext('2d')
    if (!g) return
    const [size, left, top] = fast ? [1.3, CELL.x - 100, -3] : [1.6, CELL.x - 125, 8]
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 400, 590); g.setTransform(size, 0, 0, size, -left * size, -top * size); drawHeroine(g, who.look, fast ? POSES.strike : POSES.bloom)
  }, [who, fast])
  return <div className={'hw-window' + (fast ? ' hw-window-fast' : '')}>
    <svg viewBox="-422 -195 844 390" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {Array.from({ length: 16 }, (_, n) => {
        const a = n * Math.PI / 8 + 0.1, b = a + Math.PI / 8, at = (r: number, t: number) => `${(Math.cos(t) * r).toFixed(1)} ${(Math.sin(t) * r).toFixed(1)}`
        return <path key={n} style={{ animationDelay: (fast ? (n * 7 % 16) * 14 : 250 + (n * 7 % 16) * 55) + 'ms' }} d={`M${at(120, a)}L${at(720, a)}L${at(720, b)}L${at(120, b)}z`} fill={hues[n % hues.length]} />
      })}
      <circle r="150" fill="#f6f3ec" />
    </svg>
    <canvas ref={canvas} width="400" height="590" />
    <strong>{title}</strong>
  </div>
}

/** Her mask, splitting down the middle. */
export const Cracking = ({ from, title }: { from: string; title: string }) => <div className="hw-window hw-cracking">
  <svg viewBox="-422 -195 844 390" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <path className="hw-shard-left" d="M-150-120Q-80-150 4-146L-22-60L24-10L-12 50L6 158Q-140 90-150-120z" fill={from} />
    <path className="hw-shard-right" d="M4-146Q90-150 154-120Q146 88 6 158L-12 50L24-10L-22-60z" fill={from} />
    <g className="hw-shard-left"><path d="M-112-34Q-70-74-30-36Q-70-2-112-34z" fill="#17161a" /></g><g className="hw-shard-right"><path d="M38-36Q80-74 118-34Q78-2 38-36z" fill="#17161a" /></g>
  </svg>
  <strong>{title}</strong>
</div>
