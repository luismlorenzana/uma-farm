// The Battle tab on her page: how she fights, the one rule that's hers, and her petals, which you can turn over at home.
import * as rpg from '@farm/rules/battle'
import { useGame } from '@luismlorenzana/uma-engine/react'
import { useEffect, useState } from 'react'
import { readCast } from './cast'
import { useKeepsakeNames } from './keepsakes'
import './her.css'
import { hue, Mark, StyleMark } from './parts'
import { GLASS } from './theme'
import { WORDS } from './words'

const W = WORDS.page
export default function HerBattle({ heroine }: { heroine: string }) {
  const { library, state, send } = useGame(), [sheet, setSheet] = useState<rpg.HeroineSheet>(), mine = state<rpg.RpgState>('rpg') ?? rpg.startRpg(), keepsakeName = useKeepsakeNames(library)
  useEffect(() => { let live = true; void readCast(library, [heroine]).then((cast) => { if (live) setSheet(cast.fighter(heroine).sheet) }); return () => { live = false } }, [library, heroine])
  // You know how she fights once you've been down there with her.
  if (!mine.fought?.includes(heroine)) return <div className="hb"><p>{W.unseen}</p></div>
  const turn = (petals: rpg.Petals) => { const command: rpg.RpgCommand = { type: 'rpg/petal', who: heroine, petals }; send(command) }
  const charm = (keepsakes: rpg.Keepsake[]) => { const command: rpg.RpgCommand = { type: 'rpg/charm', who: heroine, keepsakes }; send(command) }
  return sheet ? <><HowSheFights sheet={sheet} up={rpg.petalsUp(mine, heroine)} away={!!mine.fight || !!mine.night} onTurn={turn} />
    <Charm have={mine.keepsakes ?? []} hers={mine.charms?.[heroine] ?? []} holds={rpg.charmHolds(mine)} away={!!mine.fight || !!mine.night} onChange={charm} name={keepsakeName} /></> : null
}

/** Her charm: which of your keepsakes she carries, two of them and later three (docs/rpg/definition.md, HR26; docs/night.md). A keepsake
 * that goes in hers leaves anybody else's. */
export function Charm({ have, hers, holds, away, onChange, name = (one) => WORDS.keepsake[one] }: { have: readonly rpg.Keepsake[]; hers: readonly rpg.Keepsake[]; holds: number; away: boolean; onChange: (keepsakes: rpg.Keepsake[]) => void; name?: (one: rpg.Keepsake) => string }) {
  const toggle = (one: rpg.Keepsake) => onChange(hers.includes(one) ? hers.filter((other) => other !== one) : [...hers, one])
  return <div className="hb hb-charm">
    <h3>{W.charm} <small>{W.holds(hers.length, holds)}</small></h3>
    {!have.length ? <p className="hb-note">{W.noKeepsakes}</p> : <ul className="hb-keepsakes">{have.map((one) => {
      const on = hers.includes(one)
      return <li key={one}><button type="button" className="ue-button" aria-pressed={on} data-keepsake={one} disabled={away || (!on && hers.length >= holds)} onClick={() => toggle(one)}><b>{name(one)}</b><small>{WORDS.keepsakeAbout[one]}</small></button></li>
    })}</ul>}
  </div>
}

export function HowSheFights({ sheet, up, away, onTurn }: { sheet: rpg.HeroineSheet; up: rpg.Petals; away: boolean; onTurn: (petals: rpg.Petals) => void }) {
  const [flourish, does] = WORDS.flourish[sheet.flourish]
  return <div className="hb" style={hue(sheet.element)}>
    <ul className="hb-kind"><li><i><Mark element={sheet.element} /></i>{GLASS[sheet.element].name}</li><li><i><StyleMark style={sheet.style} /></i>{W.style[sheet.style]}</li><li>{W.part[sheet.part]}</li></ul>
    <p className="hb-hers"><b>{flourish}</b> {does}</p>
    <p>{W.fills} {W.habit[sheet.habit]}.</p>
    <h3>{W.petals}</h3>
    {away && <p className="hb-note">{W.down}</p>}
    <ol className="hb-petals">{(['colour', 'part', 'strike', 'stand', 'full'] as const).map((which, at) => {
      const pair = rpg.PETALS[which === 'colour' ? sheet.style : which === 'part' ? sheet.part : which]
      return <li key={which}><span>{W.on[which]}</span>{at < up.length
        ? <div>{pair.map((petal, side) => <button type="button" key={petal} className="ue-button" aria-pressed={up[at] === side} disabled={away} onClick={() => onTurn(up.map((one, i) => (i === at ? side as 0 | 1 : one)))}><b>{WORDS.petal[petal][0]}</b><small>{WORDS.petal[petal][1]}</small></button>)}</div>
        : <em>{W.opensAt[at]}</em>}</li>
    })}</ol>
  </div>
}
