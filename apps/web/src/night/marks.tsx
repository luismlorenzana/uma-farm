// One of the night's three things, drawn the same wherever it's shown: on the street, coming home, and given back by day.
import type * as rpg from '@farm/rules/battle'

const LOST_SHAPE: Record<rpg.Lost, string> = {
  key: 'M42 24a22 22 0 1 0 6 42l36 38 14-14-8-8 8-9-10-10-8 8-14-15a22 22 0 0 0-24-32zm-2 14a8 8 0 1 1 0 16 8 8 0 0 1 0-16z',
  watch: 'M54 14h20v12h-20zM64 28a40 40 0 1 1 0 80 40 40 0 0 1 0-80zm0 12a28 28 0 1 0 0 56 28 28 0 0 0 0-56zm-4 8h8v18l12 8-5 7-15-10z', letter: 'M14 34h100v64H14zM24 42l40 28 40-28z',
}
export const LostMark = ({ one }: { one: rpg.Lost }) => <svg viewBox="0 0 128 128" aria-hidden="true"><path fillRule="evenodd" d={LOST_SHAPE[one]} /></svg>
