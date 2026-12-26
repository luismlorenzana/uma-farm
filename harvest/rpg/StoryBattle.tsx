import { useState } from 'react'
import { CAST } from './cast'
import type { StoryBattleProps } from '@luismlorenzana/uma-engine/react'
import { useFighter } from './host'
import Night from './Night'

/** Plays a scene's `battle` step: `first` for her opening, `five` for the first with all of them, `masks` for a Herald. */
export default function StoryBattle({ encounter, heroine, onDone }: StoryBattleProps) {
  const fighterOf = useFighter(), [seed] = useState(() => 1 + Math.floor(Math.random() * 2 ** 30))
  return <Night which={encounter === 'five' || encounter === 'masks' ? encounter : 'first'} who={heroine ? fighterOf(heroine) : CAST[0]!} seed={seed} onDone={onDone} />
}
