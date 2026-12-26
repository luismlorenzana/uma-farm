// What a door opens on when it isn't another place: the radio, a farm's cart, the pantry, a train and your desk.
import { cartsOn, goodsOf, quarterOf, QUARTERS, type Page, type PlaceId } from '@farm/rules/world'
import { happenings, skyOf, STORY_DAYS, weatherOn } from '@luismlorenzana/uma-life'
import { emphasis, Sheet } from '@luismlorenzana/uma-engine/react'
import { useEffect, useState } from 'react'
import type { InTheCity } from './City'
import { WORDS } from './words'

export function PageSheet({ it, page, door, at, onClose }: { it: InTheCity; page: Page; door: string; at: PlaceId; onClose: () => void }) {
  const { life, farm, line } = it, carts = cartsOn(life.seed, life.day)
  if (page === 'radio') return <Radio it={it} onClose={onClose} />
  if (page === 'farm') {
    const here = quarterOf(at), today = carts[here]
    return <Sheet title={farm(here)} onClose={onClose}><p className="cy-good"><small>{WORDS.farm.came}</small><b>{WORDS.goods[today]}</b></p><p>{WORDS.farm.sends}: {goodsOf(here).filter((good) => good !== today).map((good) => WORDS.goods[good].toLowerCase()).join(', ')}.</p><p>{WORDS.farm.note}</p></Sheet>
  }
  if (page === 'pantry') return <Sheet title={WORDS.pantry.title} onClose={onClose}><ul className="cy-shelf">{QUARTERS.map((quarter) => <li key={quarter}><b>{WORDS.goods[carts[quarter]]}</b><small>{farm(quarter)}</small></li>)}</ul><p>{WORDS.pantry.note}</p></Sheet>
  if (page === 'trains') return <Sheet title={WORDS.trains.title(line(door))} onClose={onClose}><p>{WORDS.trains.not}</p><button type="button" className="ue-button" data-main onClick={onClose}>{WORDS.trains.done}</button></Sheet>
  return <Sheet title={WORDS.desk.title} onClose={onClose}><p>{WORDS.desk.clear}</p></Sheet>
}

interface Paper { title: string; days: readonly string[] }
/** The city's news: the weather, and what's going on between women you may not have met yet. A story runs four days, a line a day. */
function Radio({ it, onClose }: { it: InTheCity; onClose: () => void }) {
  const { life, library, name, her } = it, [papers, setPapers] = useState<readonly Paper[]>()
  useEffect(() => {
    let live = true
    const read = async () => {
      const rows = (await library.list('news')).filter((row) => row.kind === 'news').sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }))
      return (await Promise.all(rows.map((row) => library.find(row.id, 'news').catch(() => undefined)))).flatMap((piece) => (piece?.data.days.length === STORY_DAYS ? [piece.data] : []))
    }
    void read().catch(() => []).then((found) => { if (live) setPapers(found) })
    return () => { live = false }
  }, [library])
  const news = papers?.length ? happenings(skyOf(life, 'farm'), life.day, 3, papers.length) : []
  return (
    <Sheet title={name('radio')} onClose={onClose} wide>
      <p>{WORDS.radio.forecast[weatherOn({ game: 'farm', seed: life.seed }, life.day)]}</p>
      <ul className="cy-news">{news.map((h) => { const { title, days } = papers![h.story]!; return <li key={`${h.a}${h.story}`}><b>{title}</b><p>{emphasis(days[h.stage]!.replaceAll('{a}', her(h.a)).replaceAll('{b}', her(h.b))).map((run, i) => (run.lean ? <em key={i}>{run.text}</em> : run.text))}</p></li> })}</ul>
      {papers && !news.length && <p>{WORDS.radio.quiet}</p>}
      <button type="button" className="ue-button" data-main onClick={onClose}>{WORDS.radio.off}</button>
    </Sheet>
  )
}
