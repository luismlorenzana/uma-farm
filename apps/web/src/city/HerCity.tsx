// The City tab on her page (docs/city.md, "Facilities"): her own project, the public work she looks after if any, and the mayor's
// ask for one near her that nobody keeps. She's asked, never ordered: from Friend on she says yes. Thanking her stops it at once.
import { facilitiesOf, keeperOf, postOf } from '@farm/rules/world'
import { useGame } from '@luismlorenzana/uma-engine/react'
import type { LifeState } from '@luismlorenzana/uma-life'
import { useState } from 'react'
import { cityOf, quarterOfHer, type LookAfter, type Thank, type Town } from '../days/projects'
import { facilityState, projectName } from '../days/Town'

export default function HerCity({ heroine }: { heroine: string }) {
  const { state, send, place } = useGame(), [why, setWhy] = useState<string>(), life = state<LifeState>('life') as Town | undefined
  if (!life) return null
  const city = cityOf(life), own = facilitiesOf(city).find((one) => one.her === heroine), post = postOf(city, heroine), quarter = quarterOfHer(life, heroine)
  const act = (command: LookAfter | Thank) => { const reply = send(command); setWhy(reply.ok ? undefined : reply.reason) }
  const near = post ? [] : facilitiesOf(city).filter((one) => !one.her && one.quarter === quarter && !keeperOf(city, one))
  return <div className="fm-her-city">
    {own && <p><b>{projectName(own, place)}</b><small> · {facilityState(city, own, life.day, life.seed).words}</small></p>}
    {post ? <>
      <p>Looks after <b>{projectName(post, place)}</b><small> · {facilityState(city, post, life.day, life.seed).words}</small></p>
      <button type="button" className="ue-button" data-do="thank" onClick={() => act({ type: 'life/thank', facility: post.id })}>Thank her</button>
    </> : near.length ? near.map((one) => <button key={one.id} type="button" className="ue-button" data-do="look-after" onClick={() => act({ type: 'life/look-after', facility: one.id, her: heroine })}>Ask her to look after {projectName(one, place)}</button>)
      : <p>Nothing near her needs looking after.</p>}
    {why && <p role="alert">{why}</p>}
  </div>
}
