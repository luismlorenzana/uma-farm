import type { rpg } from '@farm/domain'
import { CAST } from './cast'
import { useHost } from './host'
import { Face } from './Hud'
import { GLASS } from './theme'
import { WORDS } from './words'

export interface Tonight { bonds: rpg.BondView[]; noticed: boolean }
const E = WORDS.evening
const bonds = (lit: (id: string) => number): rpg.BondView[] => CAST.map(one => {
  const n = lit(one.id)
  return { heroine: one.id, tier: (['met', 'friend', 'trusted', 'dating', 'true-love'] as const)[n]!, bar: n * 25, perks: { friend: n > 0, trusted: n > 1, dating: n > 2, trueLove: n > 3 } }
})
const Glove = () => <svg viewBox="0 0 64 64" aria-hidden="true"><path d="M18 60V38L8 26q-3-5 2-6 3 0 9 8V9q0-5 4-5t4 5v14V6q0-4 4-4t4 4v17V9q0-5 4-5t4 5v16-9q0-4 4-4t4 4v22q0 9-6 13v9z" fill="#f6f3ec" stroke="#17161a" strokeWidth="4" strokeLinejoin="round" /><path d="M18 52h29" stroke="#7ea2ff" strokeWidth="5" /></svg>
/** A stand-in for the day: three ways to have spent it, so you can feel what a bond does at night. Life's real days replace it. */
export function Evening({ onDone }: { onDone: (tonight: Tonight) => void }) {
  const { sound } = useHost(), go = (tonight: Tonight) => { sound.play('turn.confirm'); onDone(tonight) }
  return <div className="hw-evening">
    <h1>{E.title}</h1>
    <button type="button" onClick={() => go({ bonds: [], noticed: true })}><Glove /><b>{E.work}</b><span>{E.workNote}</span></button>
    <button type="button" onClick={() => go({ bonds: bonds(() => 2), noticed: false })}><i>{CAST.map(one => <Face key={one.id} who={one} />)}</i><b>{E.supper}</b><span>{E.supperNote}</span></button>
    <section><b>{E.alone}</b><span>{E.aloneNote}</span><div>{CAST.map(one => <button type="button" key={one.id} style={{ background: GLASS[one.element].hue }} onClick={() => go({ bonds: bonds(id => (id === one.id ? 4 : 1)), noticed: false })}><Face who={one} />{one.name}</button>)}</div></section>
  </div>
}
