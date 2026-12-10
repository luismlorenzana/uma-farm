import {
  acceptRequest, boardOpen, cancelRequest, deliverRequest, discovered, finishPlay, goToTown, kitchenBase, kitchenBuilt, kitchenPlayBlock, knowsRecipe,
  learnTroutGrill, menuLine, recipeLock, recipeWords, requestCards, requestDeliveryLock, settleUnfinished, startKitchenPlay,
  TROUT_GRILL, type FarmSave, type PlayInProgress, type PlayResult, type RegionTown, type StoryPack, type StoveTap,
} from '@farm/domain'
import { lazy, Suspense, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router'
import { serviceOf, serviceReport, type ServiceId } from '../town/services'
import { farmHref, withTownScope } from './town-scope'

const Stove = lazy(() => import('../loop/StovePlayer').then(module => ({ default: module.StoveScreen })))

export default function RegionalOfficeServices({ office, save, pack, town, active, busy, left, change, inn }: {
  office: string; save: FarmSave; pack: StoryPack; active: boolean; busy: boolean; left: number
  town?: RegionTown | undefined
  change(rule: (farm: FarmSave) => FarmSave): Promise<boolean>
  inn?: Parameters<typeof serviceReport>[3]
}) {
  const [play, setPlay] = useState<PlayInProgress | null>(null)
  const service = serviceOf(office)
  if (!service) return null
  const library = office === 'librarian'
  const cafe = office === 'cook' || office === 'cafe-host'
  const requests = cafe || office === 'courier' || office === 'baker'
  const townSave = goToTown(save)
  const enabled = active && !busy
  const act = (rule: (farm: FarmSave) => FarmSave) => change(current => rule(goToTown(current)))
  const recipeKnown = knowsRecipe(save, TROUT_GRILL)
  const menu = [menuLine(save, TROUT_GRILL, kitchenBase(save))]
  const kitchenIssue = cafe ? kitchenPlayBlock(save, menu, null, pack) : null
  const destination = town && officeDestination(office, town, active)
  const playTrout = async () => {
    let started: PlayInProgress | null = null
    if (await act(current => {
      const next = startKitchenPlay(current, [menuLine(current, TROUT_GRILL, kitchenBase(current))], null, pack)
      started = next.workshops.current
      return next
    })) setPlay(started)
  }
  const settle = async (taps: readonly StoveTap[] | null): Promise<PlayResult> => {
    let result: PlayResult | null = null
    const completed = await act(current => {
      if (current.workshops.current?.seed !== play?.seed) throw new Error('This stove session has ended.')
      const cooked = finishPlay(current, taps, { story: pack })
      result = cooked.result
      return cooked.save
    })
    if (!completed || !result) throw new Error('The result couldn’t be saved. The Kitchen can settle the batch when you return.')
    return result
  }
  return <section className="region-office-service" aria-label={service.title}>
    <h3>{service.title}</h3>
    {destination && <Link className="region-control" to={destination.to} state={{ back: true }}>{destination.label}</Link>}
    <ul className="region-offices">{serviceReport(office as ServiceId, save, pack, inn).map((line, index) => <li key={index}>{line}</li>)}</ul>
    {library && <section data-region-cookbook>
      <h3>Trout Grill</h3>
      <p>{recipeWords(TROUT_GRILL)} per portion</p>
      {recipeKnown ? <p>Trout Grill learned</p> : !kitchenBuilt(save) ? <p>Build this farm’s Kitchen first.</p> : <div className="region-controls">
        <button className="region-control" type="button" disabled={!enabled || !discovered(save, 'trout')}
          onClick={() => void act(current => learnTroutGrill(current, true))}>Learn from Trout discovery</button>
        <button className="region-control" type="button" disabled={!enabled || !!recipeLock(townSave, TROUT_GRILL)}
          onClick={() => void act(current => learnTroutGrill(current, false))}>Buy Trout Grill recipe</button>
      </div>}
    </section>}
    {cafe && <section aria-label="Kitchen at this farm">
      <h3>Kitchen</h3>
      {save.workshops.current?.play === 'kitchen' && !play
        ? <button className="region-control" type="button" disabled={!enabled}
            onClick={() => void act(current => settleUnfinished(current, { story: pack }))}>Settle the unfinished batch</button>
        : recipeKnown && <button className="region-control" type="button" disabled={!enabled || !!kitchenIssue || left === 0}
            onClick={() => void playTrout()}>Cook Trout Grill · 1 action</button>}
      {recipeKnown && kitchenIssue && !save.workshops.current && <p>{kitchenIssue}</p>}
    </section>}
    {requests && <section aria-label="Town Requests">
      <h3>Requests</h3>
      {!boardOpen(save) && <p>Meet five Umas in this town to open Requests.</p>}
      <ul className="region-offices">{requestCards(save, pack).map(card => <li key={card.slot}>
        <strong>{card.title}</strong>
        <p>{card.status === 'delivered' ? card.payment.toLocaleString() + (card.closed === save.calendar.day ? 'g due at night' : 'g paid') : card.held + '/' + card.count + ' held'}</p>
        {(card.status === 'offered' || card.status === 'cancelled') && <button type="button" className="region-control" disabled={!enabled}
          onClick={() => void act(current => acceptRequest(current, pack, card.slot, card.id))}>Accept order</button>}
        {card.status === 'accepted' && <div className="region-controls">
          <button className="region-control" type="button" disabled={!enabled || left === 0 || !!requestDeliveryLock(save, card)}
            onClick={() => void act(current => deliverRequest(current, pack, card.slot, card.id))}>Deliver order</button>
          <button className="region-control" type="button" disabled={!enabled}
            onClick={() => void act(current => cancelRequest(current, card.slot, card.id))}>Cancel order</button>
        </div>}
      </li>)}</ul>
    </section>}
    {play && createPortal(<Suspense fallback={<p role="status">Opening the stove…</p>}>
      <Stove play={play} onClose={() => setPlay(null)} settle={settle} />
    </Suspense>, document.body)}
  </section>
}

function officeDestination(office: string, town: RegionTown, active: boolean): { to: string; label: string } | null {
  const service = serviceOf(office)
  if (!service || office === 'innkeeper') return null
  if (office === 'grocer' || office === 'seed-merchant') return { to: farmHref(town, 'shop'), label: 'Shop for seeds' }
  if (office === 'smith') return { to: farmHref(town, 'forge'), label: service.link }
  if (office === 'carpenter') return active
    ? { to: withTownScope('/town?at=mayor&sheet=mayor', town), label: 'Projects and financing' }
    : { to: farmHref(town, 'next'), label: service.link }
  if (office === 'cook') return { to: withTownScope('/?region=work&sheet=kitchen', town), label: 'Open Kitchen' }
  if (['cafe-host', 'courier', 'baker'].includes(office)) return { to: withTownScope('/town?sheet=requests', town), label: 'Open Requests board' }
  if (office === 'rancher') return active
    ? { to: withTownScope('/town?at=rancher&sheet=rancher', town), label: 'Buy animals and feed' }
    : { to: farmHref(town, 'animals'), label: 'Inspect this farm’s barns' }
  if (!active && ['florist', 'expedition-outfitter'].includes(office)) return office === 'florist'
    ? { to: withTownScope('/town?sheet=events', town), label: 'Festival details' }
    : { to: withTownScope('/?region=work&peek=expeditions', town), label: 'Inspect expedition post' }
  return { to: withTownScope(service.to, town), label: service.link }
}
