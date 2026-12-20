import { ART_NAMES, FARM_BASE_SLOTS, isFarmBaseOutfit, type FarmBaseOutfit } from '@farm/domain'
import { useState } from 'react'
import { Avatar } from '../dialogue/Avatar'
import { BaseArtPlate, useBaseArt } from '../dialogue/BaseArtPlate'
import { useSeasonToday } from '../master/album-art'

const names: Record<FarmBaseOutfit, string> = {
  spring: 'Spring', summer: 'Summer', fall: 'Fall', winter: 'Winter', 'farm-work': 'Farm Work',
  'garden-party': 'Garden Party', 'magical-transformation-var01': 'Magical Girl',
  'magical-transformation-var02': 'Awakened', swimsuit: 'Swimsuit', wedding: 'Wedding', pajamas: 'Night',
}

export function LibraryWardrobe({ id, name }: { id: string; name: string }) {
  const wardrobe = useBaseArt(id)
  const season = useSeasonToday()
  const [chosen, choose] = useState<FarmBaseOutfit>()
  if (!wardrobe) return null
  const available = Object.keys(FARM_BASE_SLOTS).filter(isFarmBaseOutfit).filter(outfit => wardrobe.has(outfit))
  const today = ART_NAMES[season]
  const selected = chosen && wardrobe.has(chosen) ? chosen
    : isFarmBaseOutfit(today) && wardrobe.has(today) ? today : available[0]
  const plate = selected && wardrobe.get(selected)
  if (!selected || !plate) return null
  return <section aria-label="Wardrobe" className="my-3 flex flex-wrap items-start gap-3">
    <label className="flex flex-col gap-1">
      Wardrobe
      <select className="lib-button h-11" value={selected} onChange={event => {
        if (isFarmBaseOutfit(event.target.value)) choose(event.target.value)
      }}>
        {available.map(outfit => <option key={outfit} value={outfit}>{names[outfit]}</option>)}
      </select>
    </label>
    <div className="grid h-48 w-36 place-items-center">
      <BaseArtPlate file={plate} label={name + ' · ' + names[selected]} className="size-full object-contain"
        fallback={<Avatar id={id} label={name} size={72} />} />
    </div>
  </section>
}
