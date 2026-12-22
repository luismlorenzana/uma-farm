import { useState } from 'react'
import { CAST, fighterOf } from './cast'
import type { StoryBattleProps } from './extension'
import FirstNight from './FirstNight'

/** Plays a scene's `battle` step. Her opening asks for `first`. */
export default function StoryBattle({ heroine, onDone }: StoryBattleProps) {
  const [seed] = useState(() => 1 + Math.floor(Math.random() * 2 ** 30))
  return <FirstNight who={heroine ? fighterOf(heroine) : CAST[0]!} seed={seed} onDone={onDone} />
}
