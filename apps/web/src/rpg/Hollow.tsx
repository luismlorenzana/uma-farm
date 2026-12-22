import { useState } from 'react'
import { CAST } from './cast'
import StoryBattle from './StoryBattle'

/** `/next/rpg`: the slice, from the top. Today that's the first fight, again and again, with somebody new each time. */
export default function Hollow() {
  const [turn, setTurn] = useState(0)
  return <StoryBattle key={turn} encounter="first" heroine={CAST[turn % CAST.length]!.id} onDone={() => setTurn(turn + 1)} />
}
