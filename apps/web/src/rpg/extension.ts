// How the Hollow joins the new game: the shapes of uma-engine 0.2.0's `Extension`, copied until that package lands here. Then
// this file goes, and next.tsx imports the real one.
import type { rpg } from '@farm/domain'
import type { ComponentType } from 'react'

type Load<P = object> = () => Promise<{ default: ComponentType<P> }>
export interface StoryBattleProps { encounter: string; heroine?: rpg.HeroineId; onDone: (report: rpg.BattleReport) => void }
export interface Extension {
  id: string
  screens?: { path: string; title: string; load: Load; menu?: boolean; ownFrame?: true }[]
  battle?: { load: Load<StoryBattleProps> }
}
