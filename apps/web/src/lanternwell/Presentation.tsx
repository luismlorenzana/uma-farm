import { useEffect, useState, type ReactNode } from 'react'
import { ART_NAMES, dateOf, type FarmBaseOutfit, type LanternwellAsset, type LanternwellPresentation } from '@farm/domain'
import { readLanternwellAsset } from './art-load'
import { FullFramePortrait } from '../dialogue/calendar-presentation'
import { useLanternwellGame } from './GameContext'

export const placePlate = (presentation: LanternwellPresentation | undefined, place: string | undefined) =>
  presentation?.places.find(binding => binding.place === place)?.plate

export const seasonalPortrait = (day: number) => ART_NAMES[dateOf(day).season] as FarmBaseOutfit

export const chapterVisual = (presentation: LanternwellPresentation | undefined, chapter: string, node: string) =>
  presentation?.scenes.find(binding => binding.chapter === chapter && binding.node === node)

function usePicture(asset?: LanternwellAsset) {
  const [picture, setPicture] = useState<{ source: string; url: string }>()
  const sha256 = asset?.sha256
  const bytes = asset?.bytes
  useEffect(() => {
    if (!sha256 || !bytes) return
    let live = true
    let url: string | undefined
    void readLanternwellAsset({ sha256, bytes }).then(data => {
      if (!live) return
      url = URL.createObjectURL(new Blob([new Uint8Array(data)], { type: 'image/webp' }))
      setPicture({ source: sha256, url })
    }).catch(() => { /* The labelled scene can render behind the optional picture. */ })
    return () => {
      live = false
      if (url) URL.revokeObjectURL(url)
    }
  }, [sha256, bytes])
  return picture?.source === sha256 ? picture?.url : undefined
}

export function StandardPicture({ presentation, asset, fallback, className, consumer }: {
  presentation?: LanternwellPresentation; asset?: string; fallback?: ReactNode; className?: string; consumer: string
}) {
  const file = presentation && asset && Object.hasOwn(presentation.assets, asset) ? presentation.assets[asset] : undefined
  const visual = useLanternwellGame()?.visuals
  const url = usePicture(visual === 'loading' || (file && visual?.retired.has(file.sha256)) ? undefined : file)
  const [failed, setFailed] = useState('')
  return url && failed !== url ? <img key={url} alt="" className={className} src={url} data-lw-asset={asset}
    data-lw-consumer={consumer} onError={() => setFailed(url)} /> : fallback ?? null
}

export function StandardBackdrop({ presentation, place, plate, className = 'lw-scene-plate', consumer, fallbackKey = consumer }: {
  presentation?: LanternwellPresentation; place?: string; plate?: string; className?: string; consumer: string; fallbackKey?: string
}) {
  const game = useLanternwellGame()
  const visuals = game?.visuals
  const scene = plate ? presentation?.assets[plate] : undefined
  const eligible = scene && visuals !== 'loading' && visuals?.retired.has(scene.sha256) ? undefined : plate
  const map = game?.identity && presentation?.areaMaps?.find(row => row.anchors.some(anchor => anchor.place === place))
  return <StandardPicture presentation={presentation} asset={eligible ?? placePlate(presentation, place) ?? (map ? map.plate : undefined)}
    className={className} consumer={consumer}
    fallback={<span className="lw-schematic-plate" aria-hidden="true" data-lw-fallback={fallbackKey} />} />
}

export function StandardPortrait({ presentation, actor, outfit, expression, replacement, consumer, dialogue = false, visualRevision }: {
  presentation?: LanternwellPresentation; actor: string; outfit?: FarmBaseOutfit; expression?: string; replacement?: string; consumer: string; dialogue?: boolean; visualRevision?: string
}) {
  const game = useLanternwellGame()
  const visual = game?.visuals
  const portrait = presentation?.portraits.find(binding => binding.actor === actor)
  const selected = outfit ? portrait?.outfits?.[outfit] ?? portrait : portrait
  const overlay = expression && selected && Object.hasOwn(selected.expressions, expression) ? selected.expressions[expression] : undefined
  const prior = selected && presentation?.assets[selected.base]
  const layers = visual === 'loading' ? undefined : visual?.portraits.get(actor)
  const unavailable = !prior || (visual !== 'loading' && visual?.retired.has(prior.sha256))
  const exact = layers?.get(outfit ?? 'spring')
  const current = visual === 'loading' ? undefined : visual?.currentBaseArt?.get(actor)?.get(outfit ?? 'spring')
  const neutral = current ?? (unavailable ? exact ?? layers?.get('spring') : outfit && selected === portrait ? exact : undefined)
  const fallbackBase = selected?.base !== portrait?.base ? portrait?.base : undefined
  if (!portrait && !replacement && !neutral && !dialogue) return null
  const normal = <PortraitLayers presentation={presentation} base={selected?.base} expression={dialogue ? undefined : overlay} neutral={neutral}
    consumer={consumer} fallbackBase={fallbackBase} />
  return <div className="lw-standard-portrait" aria-hidden="true">
    {replacement ? <StandardPicture presentation={presentation} asset={replacement} consumer={consumer}
      fallback={normal} /> : dialogue && game ? <FullFramePortrait revision={visualRevision} label={game.rules.people.get(actor)?.name ?? 'Resident'}
        request={{ mode: 'lanternwell', release: game.release, actorId: actor, outfitId: outfit ?? 'spring',
          expressionId: expression ?? 'neutral', consumer: 'dialogue' }} fallback={normal} /> : normal}
  </div>
}

function PortraitLayers({ presentation, base, expression, consumer, fallbackBase, neutral }: {
  presentation?: LanternwellPresentation; base?: string; expression?: string; consumer: string; fallbackBase?: string; neutral?: LanternwellAsset
}) {
  const visual = useLanternwellGame()?.visuals
  const file = base && presentation && Object.hasOwn(presentation.assets, base) ? presentation.assets[base] : undefined
  const exact = neutral ?? file
  const url = usePicture(visual === 'loading' || (exact && visual?.retired.has(exact.sha256)) ? undefined : exact)
  const [failed, setFailed] = useState('')
  return url && url !== failed ? <>
    <img key={url} alt="" src={url} data-lw-asset={neutral?.sha256 ?? base} data-lw-consumer={consumer} onError={() => setFailed(url)} />
    {!neutral && <StandardPicture presentation={presentation} asset={expression} className="lw-expression"
      consumer={consumer + '-expression'} />}
  </> : <StandardPicture presentation={presentation} asset={fallbackBase ?? (neutral ? base : undefined)} consumer={consumer}
    fallback={<span className="lw-schematic-person" data-lw-fallback={consumer} />} />
}
