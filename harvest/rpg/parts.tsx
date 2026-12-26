import * as rpg from '@farm/rules/battle'
import { GLASS } from './theme'

/** An element's shape. */
export const Mark = ({ element, className }: { element: rpg.Element; className?: string }) =>
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true"><path fillRule="evenodd" d={GLASS[element].shape} fill="currentColor" /></svg>

/**
 * Half of a round pane. Opposites are the two halves of one piece of glass: hers on her button, theirs over their heads. The
 * broken edges fit, and that's how the player learns what beats what.
 */
export function Half({ element, side, shut }: { element: rpg.Element; side: 'left' | 'right'; shut?: boolean }) {
  const { hue, shape } = GLASS[element], edge = 'L30 14L24 23L31 33L25 42L30 60'
  return <svg viewBox="0 0 60 60" className={'hw-half hw-half-' + side} aria-hidden="true">
    <path d={side === 'left' ? 'M30 2' + edge.replace('L30 60', 'L30 58') + 'A28 28 0 0 1 30 2z' : 'M30 2' + edge.replace('L30 60', 'L30 58') + 'A28 28 0 0 0 30 2z'} fill={shut ? '#3b3a40' : hue} stroke="#17161a" strokeWidth="3.5" strokeLinejoin="round" />
    <g transform={`translate(${side === 'left' ? 6.5 : 33.5} 20) scale(.83)`} fill={shut ? '#77757a' : '#17161a'}><path fillRule="evenodd" d={shape} /></g>
    {shut && <path d={side === 'left' ? 'M6 22H26M4 38H26' : 'M34 22H55M34 38H56'} stroke="#8b888f" strokeWidth="3" />}
  </svg>
}
/** A few words with *one* that matters. */
export const Said = ({ text }: { text: string }) => <>{text.split('*').map((bit, i) => i % 2 ? <em key={i}>{bit}</em> : bit)}</>
