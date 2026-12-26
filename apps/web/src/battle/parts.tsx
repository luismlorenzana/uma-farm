// The small marks everything on the screen is made of. A colour never stands alone: each has a shape, and each shape a word.
import type * as rpg from '@farm/rules/battle'
import type { CSSProperties } from 'react'
import { GLASS } from './theme'
import { WORDS } from './words'

const Svg = ({ d, box = 24, ...more }: { d: string; box?: number; fillRule?: 'evenodd'; className?: string }) => <svg viewBox={`0 0 ${box} ${box}`} aria-hidden="true" className={more.className}><path fill="currentColor" fillRule={more.fillRule} d={d} /></svg>
/** An element's shape. */
export const Mark = ({ element, className }: { element: rpg.Element; className?: string }) => <Svg d={GLASS[element].shape} fillRule="evenodd" {...(className && { className })} />
export const hue = (element: rpg.Element): CSSProperties => ({ '--hue': GLASS[element].hue }) as CSSProperties

/** Half of a round pane. Opposites are the two halves of one piece of glass: hers on her button, theirs over their heads. The
 * broken edges fit, and that's how the player learns what beats what. */
export function Half({ element, side, shut }: { element: rpg.Element; side: 'left' | 'right'; shut?: boolean }) {
  const { hue: colour, shape } = GLASS[element], edge = 'L30 14L24 23L31 33L25 42L30 58'
  return <svg viewBox="0 0 60 60" className={`hw-half hw-half-${side}`} aria-hidden="true">
    <path d={`M30 2${edge}A28 28 0 0 ${side === 'left' ? 1 : 0} 30 2z`} fill={shut ? '#3b3a40' : colour} stroke="#17161a" strokeWidth="3.5" strokeLinejoin="round" />
    <g transform={`translate(${side === 'left' ? 6.5 : 33.5} 20) scale(.83)`} fill={shut ? '#77757a' : '#17161a'}><path fillRule="evenodd" d={shape} /></g>
    {shut && <path d={side === 'left' ? 'M6 22H26M4 38H26' : 'M34 22H55M34 38H56'} stroke="#8b888f" strokeWidth="3" />}
  </svg>
}

const THING = {
  umbrella: 'M12 1C6 2 2 6 2 12c2-2 4-2 5 0 1-2 3-2 4 0v7a1.5 1.5 0 0 1-3 0H6a3.5 3.5 0 0 0 7 0v-7c1-2 3-2 4 0 1-2 3-2 5 0 0-6-4-10-10-11z',
  suitcase: 'M8 2h8v4h5v15H3V6h5zm2 2v2h4V4zM3 12l3 2 3-2 3 2 3-2 3 2 3-2v3l-3 2-3-2-3 2-3-2-3 2-3-2z',
  clock: 'M12 1a11 11 0 1 1 0 22 11 11 0 0 1 0-22zm-1.3 4.5v7.5l5.5 3.2 1.2-2.1-4.2-2.5V5.5z',
  herald: 'M3 5q9-4 18 0q0 13-9 18Q3 18 3 5zm3.5 5q2.5-2.5 4.5 0-2 2.5-4.5 0zm6.5 0q2-2.5 4.5 0-2.5 2.5-4.5 0z',
  root: 'M10 23V14Q4 14 3 6q6-1 8 5 0-6 4-10 4 5 1 10 4-3 6 0-3 4-8 4v8z',
} as const
export const Thing = ({ foe }: { foe: Pick<rpg.Foe, 'thing' | 'plan'> }) => <Svg d={THING[foe.plan === 'root' ? 'root' : foe.thing]} fillRule="evenodd" />
export const Bolt = () => <Svg d="M14 1L4 14h6l-2 9 11-14h-7z" />
export const LanternMark = () => <Svg d="M8 1h8v3H8zM9 20h6v3H9zM7 5h10q4 3 4 7t-4 7H7q-4-3-4-7t4-7z" />
export const Shield = () => <Svg d="M12 1l9 4v7q0 8-9 11-9-3-9-11V5z" />
export const Unknown = () => <Svg d="M12 2q7 0 7 6 0 4-5 6v3h-4v-5q5-1 5-4 0-2-3-2t-3 3H5q0-7 7-7zM10 19h4v4h-4z" />
/** How she fights, which is also what opens a trouble. */
const STYLE = { blade: 'M3 21l4-4L19 3h2v2L8 18l-3 4zM4 14l6 6', shot: 'M5 3Q20 5 21 20M5 3v6M5 3h6M4 20L18 6', spell: 'M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3z' } as const
export const StyleMark = ({ style }: { style: rpg.Style | 'any' }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={STYLE[style === 'any' ? 'spell' : style]} fill={style === 'spell' || style === 'any' ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2.6" strokeLinejoin="round" /></svg>
/** Lifts point up and drops point down, and each pair has its own shape. */
const STATE: Record<rpg.State, string> = {
  bright: 'M12 2l9 11h-5v9H8v-9H3z', dim: 'M12 22L3 11h5V2h8v9h5z', veiled: 'M12 1l9 4v7q0 8-9 11-9-3-9-11V5z', bare: 'M12 1l9 4v7q0 8-9 11l2-8-4-4 3-5zM9 3L3 5v7q0 6 5 9l-1-7 3-4z',
  swift: 'M2 4l9 8-9 8zM12 4l9 8-9 8z', slow: 'M22 4l-9 8 9 8zM12 4l-9 8 9 8z',
}
export const States = ({ states }: { states: rpg.States }) => <>{(Object.keys(states) as rpg.State[]).map((state) => <span key={state} className="hw-state" data-drop={['dim', 'bare', 'slow'].includes(state) || undefined} role="img" aria-label={WORDS.state[state][0]} data-about={`${WORDS.state[state][0]}: ${WORDS.state[state][1]}.`}><Svg d={STATE[state]} /></span>)}</>

/** A few words with *one* that matters. */
export const Said = ({ text }: { text: string }) => <>{text.split('*').map((bit, i) => (i % 2 ? <em key={i}>{bit}</em> : bit))}</>
export const Lantern = () => <svg viewBox="0 0 80 96" aria-hidden="true"><path d="M28 3h24v9H28zM31 85h18v8H31z" fill="#17161a" /><path d="M24 11h32q16 15 16 37T56 86H24Q8 70 8 48t16-37z" fill="#ffd98f" stroke="#17161a" strokeWidth="4" /><path d="M10 33h60M10 64h60M26 12v74M54 12v74" stroke="#17161a" strokeWidth="3" /></svg>
