// The whole city on one sheet of paper: five quarters, your house and the station, one tap from any of them to any other. Each says who
// you know there at this time of day, and what its farm sent in.
import { calendarOf, seasonalLook } from '@luismlorenzana/uma-life'
import { cartsOn, QUARTERS, quarterOf, type PlaceId } from '@farm/rules/world'
import { Picture, useLayer } from '@luismlorenzana/uma-engine/react'
import type { InTheCity } from './City'
import { busyIn } from './who'
import { WORDS } from './words'
import { streetSign } from '../days/projects'

const FACES = 4
export function CityMap({ it, at, onGo, onClose }: { it: InTheCity; at: PlaceId; onGo: (place: PlaceId) => void; onClose: () => void }) {
  const { life, name, farm, her, people } = it, busy = busyIn(life), carts = cartsOn(life.seed, life.day)
  useLayer(onClose)
  return (
    <div className="cy-map" role="dialog" aria-modal aria-label={WORDS.whole}>
      <Paper />
      <header><h2>{WORDS.whole}</h2><span>{calendarOf('farm').parts[life.part]}</span><button type="button" onClick={onClose}>{WORDS.close}</button></header>
      {QUARTERS.map((quarter) => {
        const there = people.filter((p) => p.quarter === quarter), later = !!busy && busy !== quarter, known = there.filter((p) => p.known).map((p) => her(p.heroine))
        return (
          <button key={quarter} type="button" className="cy-quarter" data-of={quarter} data-here={quarterOf(at) === quarter || undefined} data-later={later || undefined} autoFocus={quarterOf(at) === quarter} onClick={() => onGo(quarter)}
            aria-label={`${name(quarter)}. ${known.length ? WORDS.here(known) : WORDS.nobody}`}>
            <b>{name(quarter)}</b>
            <span className="cy-faces">{there.slice(0, FACES).map((p) => (p.known ? <i key={p.heroine} data-wants={p.wants || undefined}><Picture slot={{ kind: 'expression', subject: p.heroine, look: seasonalLook(life, p.heroine) }} /></i> : <i key={p.heroine} data-new>?</i>))}{there.length > FACES && <small>+{there.length - FACES}</small>}{!there.length && <small>{WORDS.nobody}</small>}</span>
            <small>{streetSign(life, quarter) ?? (later && there.length ? WORDS.later : WORDS.brings(WORDS.goods[carts[quarter]], farm(quarter)))}</small>
          </button>
        )
      })}
      <div className="cy-between">{(['house', 'station'] as const).map((place) => <button key={place} type="button" data-here={at === place || undefined} onClick={() => onGo(place)}>{name(place)}</button>)}</div>
    </div>
  )
}

/** The hill, the river, the works' smoke and the sea, and the tram that joins them. */
function Paper() {
  return (
    <svg className="cy-paper" viewBox="0 0 844 390" preserveAspectRatio="none" aria-hidden>
      <rect width="844" height="390" fill="#f6e8c8" />
      <path d="M0 0h330q-20 70-120 96T0 190z" fill="#dfe0b4" /><path d="M30 120q70-52 160-34M20 150q90-60 200-40M60 80q60-30 130-22" fill="none" stroke="#b9bf83" strokeWidth="2.5" />
      <path d="M844 226q-120 6-170 70t-60 94h230z" fill="#a9cdd3" /><path d="M0 330q150-46 300-16t320 40q40 12 60 36H0z" fill="#b8d6d8" /><path d="M40 356q60-14 120 0t120 0M700 300q30-10 60 0t60 0" fill="none" stroke="#86b3ba" strokeWidth="2.5" />
      <path d="M560 0h284v150q-120 20-200-20T560 0z" fill="#ecc9ad" /><path d="M770 22q14-16 2-30M800 34q14-16 2-30" fill="none" stroke="#c79a7e" strokeWidth="4" strokeLinecap="round" />
      <path d="M140 150C260 200 330 150 422 150S600 200 704 150M422 150C420 240 200 230 140 285M140 285C330 330 560 330 704 285" fill="none" stroke="#7a4e2a" strokeWidth="6" strokeLinecap="round" /><path d="M140 150C260 200 330 150 422 150S600 200 704 150M422 150C420 240 200 230 140 285M140 285C330 330 560 330 704 285" fill="none" stroke="#fdf5e2" strokeWidth="2" strokeDasharray="7 7" />
    </svg>
  )
}
