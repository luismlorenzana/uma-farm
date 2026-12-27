// docs/life.md. Follow the day's lead into the same streets you can reach from the map.
import { placeFor, quarterOf, QUARTERS, type PlaceId } from '@farm/rules/world'
import { bondOf, newFace } from '@luismlorenzana/uma-life'
import type { DayPlaceProps } from '@luismlorenzana/uma-life/react'
import { useState } from 'react'
import { Walking, useCity } from './City'
import { areaOf } from './who'

export default function CityDay({ area, busy, onArea, onVisit, people }: DayPlaceProps) {
  const city = useCity()
  const quarter = QUARTERS.find((q) => areaOf(q).id === area) ?? QUARTERS[0]
  const [walked, setWalked] = useState<{ area: string; here: PlaceId }>()
  const allowed = new Set(people.filter((person) => person.may).map((person) => person.heroine))
  const near = city.people.map((p) => ({ ...p, may: p.may && (p.quarter !== quarter || allowed.has(p.heroine)) }))
  const present = near.filter((p) => p.quarter === quarter)
  const first = present.find((p) => p.may && !p.known) ?? present.find((p) => p.may && p.wants) ?? present.find((p) => p.may)
  const here = walked?.area === area ? walked.here : first ? placeFor(quarter, first.spot) : quarter
  const move = (place: PlaceId) => {
    const id = areaOf(quarterOf(place)).id
    if (id !== area) onArea(id)
    setWalked({ area: id, here: place })
  }
  const visit = (id: string) => {
    const at = people.find((p) => p.heroine === id), local = present.find((p) => p.heroine === id)
    if (!busy && at?.may && at.area === area && local && placeFor(quarter, local.spot) === here) onVisit(id)
  }
  const life = city.life
  if (!life) return null
  const wanted = newFace(life, 'farm')?.heroine
  const lead = near.find((p) => p.may && p.heroine === wanted) ?? near.find((p) => p.may && !bondOf(life, p.heroine).tier)
  const target = lead && placeFor(lead.quarter, lead.spot)
  const find = target && target !== here && !busy ? { label: city.name(target), follow: () => move(target) } : undefined
  return <Walking it={{ ...city, life, people: near }} walk={{ here, move, visit, busy, ...(find && { find }) }} />
}
