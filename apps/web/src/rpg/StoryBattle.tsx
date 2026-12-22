import { useState } from 'react'
import { CAST, fighterOf } from './cast'
import type { StoryBattleProps } from './extension'
import Night from './Night'

/** Plays a scene's `battle` step: `first` for her opening, `five` for the first fight with all of them. */
export default function StoryBattle({ encounter, heroine, onDone }: StoryBattleProps) {
  const [seed] = useState(() => 1 + Math.floor(Math.random() * 2 ** 30))
  return <Night which={encounter === 'five' ? 'five' : 'first'} who={heroine ? fighterOf(heroine) : CAST[0]!} seed={seed} onDone={onDone} />
}
