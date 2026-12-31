// What a door opens on when it isn't another place: the radio, a farm's cart, the pantry, a train and your desk.
import { baseEffects, boonsOf, cartsOn, givenOn, goodsOf, homePart, isRadioDay, radioQuestion, levels, quarterOf, QUARTERS, SIDES, UPKEEP, type Page, type PlaceId, type Side, type StoresView } from '@farm/rules/world'
import { happenings, skyOf, STORY_DAYS, weatherOn } from '@luismlorenzana/uma-life'
import * as rpg from '@farm/rules/battle'
import type { StoryState } from '@luismlorenzana/uma-engine'
import { emphasis, Sheet } from '@luismlorenzana/uma-engine/react'
import { useEffect, useState } from 'react'
import { WORDS as BATTLE } from '../battle/words'
import { GLASS } from '../battle/theme'
import { useKeepsakeNames } from '../battle/keepsakes'
import { lineRuns } from '../road/arc'
import type { Interview as InterviewCommand, Room, Town } from '../days/projects'
import { projectName } from '../days/Town'
import type { InTheCity } from './City'
import { WORDS } from './words'

export function PageSheet({ it, page, door, at, onClose }: { it: InTheCity; page: Page; door: string; at: PlaceId; onClose: () => void }) {
  const { life, farm, line } = it, carts = cartsOn(life.seed, life.day), given = givenOn((life as Town).city, life.day)
  /** A farm whose crew was given what they asked this season sends two (docs/city.md, "The green belt's agreements"). */
  const second = (quarter: (typeof QUARTERS)[number]) => { const all = goodsOf(quarter); return given.includes(quarter) && all.length > 1 ? all[(all.indexOf(carts[quarter]) + 1) % all.length] : undefined }
  if (page === 'radio') return <Radio it={it} onClose={onClose} />
  if (page === 'farm') {
    const here = quarterOf(at), today = carts[here]
    return <Sheet title={farm(here)} onClose={onClose}><p className="cy-good"><small>{WORDS.farm.came}</small><b>{WORDS.goods[today]}{second(here) && ` · ${WORDS.goods[second(here)!]}`}</b></p><p>{WORDS.farm.sends}: {goodsOf(here).filter((good) => good !== today).map((good) => WORDS.goods[good].toLowerCase()).join(', ')}.</p><p>{WORDS.farm.note}</p></Sheet>
  }
  if (page === 'pantry') return <Sheet title={WORDS.pantry.title} onClose={onClose}><ul className="cy-shelf">{QUARTERS.map((quarter) => { const more = second(quarter); return <li key={quarter}><b>{WORDS.goods[carts[quarter]]}{more && ` · ${WORDS.goods[more]}`}</b><small>{farm(quarter)}</small></li> })}</ul><p>{WORDS.pantry.note}</p></Sheet>
  if (page === 'trains') return <Platform it={it} door={door} onClose={onClose} />
  if (page === 'bench') return <Bench it={it} onClose={onClose} />
  if (page === 'glass') return <Glass it={it} at={at} onClose={onClose} />
  if (page === 'rooms') return <Rooms it={it} onClose={onClose} />
  return <Sheet title={WORDS.desk.title} onClose={onClose}><p>{WORDS.desk.clear}</p></Sheet>
}

/** The rooms upstairs (docs/city.md, "Your house"): one for each woman who's moved in, hers alone. She chooses its side, and on
 * her side of the day she's in it. */
function Rooms({ it, onClose }: { it: InTheCity; onClose: () => void }) {
  const { life, send, go, her } = it, town = life as Town, wives = Object.keys(town.bonds).filter((id) => town.bonds[id]?.tier === 'true-love').sort()
  const choose = (id: string, side: Side) => { const command: Room = { type: 'life/room', her: id, side }; send(command) }
  return <Sheet title={WORDS.rooms.title} onClose={onClose}>
    {!wives.length ? <p>{WORDS.rooms.none}</p> : <ul className="cy-rooms">{wives.map((id) => {
      const side = town.rooms?.[id], home = side && life.part === homePart(side)
      return <li key={id}><b>{her(id)}</b>
        {side ? <><small>{WORDS.rooms[side]} · {home ? WORDS.rooms.in : WORDS.rooms.out}</small>
          {/* In her room on her side of the day, Life has her there, so a visit is an ordinary one (docs/city.md, "Your house"). */}
          {home && town.homes?.[id] && <button type="button" className="ue-button" data-do="visit" onClick={() => go(`life/visit/${id}`)}>{WORDS.rooms.visit}</button>}
          <button type="button" className="ue-button" data-do="plans" onClick={() => go(`life/her/${id}`)}>{WORDS.rooms.plans}</button></>
          : <><small>{WORDS.rooms.choose}</small>{SIDES.map((one) => <button key={one} type="button" className="ue-button" data-side={one} onClick={() => choose(id, one)}>{WORDS.rooms[one]}</button>)}</>}
      </li>
    })}</ul>}
    <button type="button" className="ue-button" data-main onClick={onClose}>{WORDS.rooms.done}</button>
  </Sheet>
}

/** A pane by its colour and its cut, as the fight says it. */
const paneName = (pane: rpg.Pane) => [BATTLE.cut[rpg.cutOf(pane)], GLASS[rpg.elementOf(pane)].name].filter(Boolean).join(' ')
/** Your lantern's glass, beside the workbench (docs/rpg/definition.md, HR18): the panes you'll carry down, up to what the lantern holds,
 * and two melted into a third, at the Lantern House. */
export function Glass({ it, at, onClose }: { it: InTheCity; at: PlaceId; onClose: () => void }) {
  const { state, send } = it, mine = state<rpg.RpgState>('rpg') ?? rpg.startRpg(), most = rpg.holds(rpg.rankOf(mine)), W = WORDS.glass
  const [picked, setPicked] = useState<rpg.Pane[]>(mine.held ?? []), [melting, setMelting] = useState<rpg.Pane[]>([]), [cut, setCut] = useState<'wide' | 'ward' | 'deep'>('wide'), [said, setSaid] = useState<string>()
  const pick = (pane: rpg.Pane) => setPicked(picked.includes(pane) ? picked.filter((one) => one !== pane) : picked.length < most ? [...picked, pane] : picked)
  const keep = () => { const command: rpg.RpgCommand = { type: 'rpg/hold', panes: picked }, reply = send(command); setSaid(reply.ok ? W.chosen(picked.map(paneName).join(', ')) : reply.reason) }
  const meltable = mine.glass.filter((pane) => rpg.cutOf(pane) !== 'hers')
  const toMelt = (pane: rpg.Pane) => setMelting(melting.includes(pane) ? melting.filter((one) => one !== pane) : [...melting, pane].slice(-2))
  const melt = () => {
    const [first, second] = melting
    if (!first || !second) return
    const command: rpg.RpgCommand = { type: 'rpg/melt', of: [first, second], cut, at }, reply = send(command)
    setSaid(reply.ok ? W.melted(paneName(rpg.paneOf(rpg.elementOf(first), cut))) : reply.reason); if (reply.ok) { setMelting([]); setPicked(picked.filter((one) => one !== first && one !== second)) }
  }
  return <Sheet title={W.title} onClose={onClose}>
    {!mine.glass.length ? <p>{W.none}</p> : <>
      <p>{mine.held ? W.chosen(rpg.lanternPanes(mine).map(paneName).join(', ')) : W.itself}</p>
      <fieldset className="cy-glass"><legend>{W.carry(most)}</legend>{mine.glass.map((pane) => <button key={pane} type="button" className="ue-button" data-pane={pane} aria-pressed={picked.includes(pane)} disabled={!picked.includes(pane) && picked.length >= most} onClick={() => pick(pane)}>
        <i style={{ color: GLASS[rpg.elementOf(pane)].hue }} aria-hidden>◆</i> {paneName(pane)}{rpg.cutOf(pane) === 'hers' && <small>{W.mine}</small>}</button>)}</fieldset>
      <button type="button" className="ue-button" data-do="hold" disabled={!picked.length} onClick={keep}>{W.keep}</button>
      {meltable.length >= 2 && <fieldset className="cy-glass"><legend>{W.melt}</legend><p>{W.meltNote}</p>
        {meltable.map((pane) => <button key={pane} type="button" className="ue-button" data-melt={pane} aria-pressed={melting.includes(pane)} onClick={() => toMelt(pane)}>
          {paneName(pane)}{melting[0] === pane ? <small>{W.first}</small> : melting[1] === pane ? <small>{W.second}</small> : null}</button>)}
        <div className="cy-cuts">{(['wide', 'ward', 'deep'] as const).map((one) => <button key={one} type="button" className="ue-button" data-cut={one} aria-pressed={cut === one} onClick={() => setCut(one)}>{W.cut[one]}</button>)}</div>
        <button type="button" className="ue-button" data-do="melt" disabled={melting.length < 2} onClick={melt}>{W.go}</button>
      </fieldset>}
    </>}
    {said && <p role="status">{said}</p>}
    <button type="button" className="ue-button" data-main onClick={onClose}>{W.done}</button>
  </Sheet>
}

/** Your workbench: a keepsake made at home, once a week, the next you haven't got (docs/night.md, "The night's extras"). */
function Bench({ it, onClose }: { it: InTheCity; onClose: () => void }) {
  const { life, state, send, library } = it, mine = state<rpg.RpgState>('rpg') ?? rpg.startRpg(), next = rpg.nextKeepsake(mine), [made, setMade] = useState(false), keepsakeName = useKeepsakeNames(library)
  const every = rpg.benchDays({ boons: boonsOf(levels((life as Town).city, baseEffects(rpg.openBases(state<{ jobs?: Record<string, string[]> }>('road')?.jobs)))) }), wait = mine.madeOn === undefined ? 0 : Math.max(0, every - (life.day - mine.madeOn))
  const make = () => { const command: rpg.RpgCommand = { type: 'rpg/make' }; if (send(command).ok) setMade(true) }
  return <Sheet title={WORDS.bench.title} onClose={onClose}>
    {made ? <p role="status">{WORDS.bench.made}</p> : !next ? <p>{WORDS.bench.all}</p> : <>
      <p className="cy-good"><small>{WORDS.bench.next}</small><b>{keepsakeName(next)}</b></p><p>{BATTLE.keepsakeAbout[next]}.</p>
      {wait ? <p>{WORDS.bench.wait(wait)}</p> : <button type="button" className="ue-button" data-main data-do="make" onClick={make}>{WORDS.bench.make}</button>}
    </>}
    {(made || wait > 0 || !next) && <button type="button" className="ue-button" onClick={onClose}>{WORDS.bench.done}</button>}
  </Sheet>
}

/** A platform: where its line goes, and a train once one of that city's teams is home with you (docs/night.md, "The road"). */
function Platform({ it, door, onClose }: { it: InTheCity; door: string; onClose: () => void }) {
  const { line, cityOn, library, state, go, send } = it, city = cityOn(door), story = state<StoryState>('story'), [runs, setRuns] = useState<boolean>(), [why, setWhy] = useState<string>()
  // A trade run by this line (docs/city.md, "Gathering"): back after its days, never failing, gathered at your desk.
  const away = state<StoresView>('stores')?.away?.find((one) => city && one.who.includes(city)), left = away && Math.max(0, UPKEEP.runs.trade.days - away.days)
  const trade = () => { const reply = send({ type: 'stores/send', run: 'trade', who: [city!] } as never); setWhy(reply.ok ? undefined : reply.reason) }
  useEffect(() => { let live = true; if (city) void lineRuns(library, story, city).then((yes) => { if (live) setRuns(yes) }, () => { if (live) setRuns(false) }); else setRuns(false); return () => { live = false } }, [library, story?.played.length, city])  // eslint-disable-line react-hooks/exhaustive-deps -- only a scene that ended opens a line
  return <Sheet title={WORDS.trains.title(line(door))} onClose={onClose}>
    <p>{runs ? WORDS.trains.runs : WORDS.trains.not}</p>
    {runs && city && (away ? <p role="status">{left ? WORDS.trains.away(left) : WORDS.trains.back}</p>
      : <button type="button" className="ue-button" data-do="trade" onClick={trade}>{WORDS.trains.trade}<small> · {amountsWords(UPKEEP.runs.trade.brings)}</small></button>)}
    {why && <p role="alert">{why}</p>}
    {runs && city ? <button type="button" className="ue-button" data-main data-do="train" onClick={() => go(`road/${city}`)}>{WORDS.trains.take}</button>
      : <button type="button" className="ue-button" data-main onClick={onClose}>{WORDS.trains.done}</button>}
  </Sheet>
}

const amountsWords = (amounts: Readonly<Record<string, number>>) => Object.entries(amounts).map(([store, n]) => `+${n} ${WORDS.stores[store as keyof typeof WORDS.stores] ?? store}`).join(', ')

/** The radio's interview room, the day before the council sits, and what the city heard the day after (docs/city.md). */
function Interview({ it }: { it: InTheCity }) {
  const { life, send, name, place, her } = it, city = (life as Town).city, [why, setWhy] = useState<string>()
  if (city?.radio?.day === life.day - 1) return <p className="cy-heard">{WORDS.radio.heard(city.radio.choice, name(city.radio.about))}</p>
  if (!isRadioDay(life.day) || !city) return null
  if (city.radio?.day === life.day) return <p role="status">{WORDS.radio.given}</p>
  const question = radioQuestion(city, life.day, life.seed)
  const answer = (choice: 0 | 1) => { const command: InterviewCommand = { type: 'life/radio', choice }, reply = send(command); setWhy(reply.ok ? undefined : reply.reason) }
  return <section className="cy-interview" aria-label={WORDS.radio.room}>
    <h3>{WORDS.radio.room}</h3>
    <p>{question.project ? WORDS.radio.line(projectName(question.project, place, question.project.her && her(question.project.her))) : WORDS.radio.behind(name(question.quarter))}</p>
    {WORDS.radio.answers.map((label, i) => <button key={label} type="button" className="ue-button" data-do={`radio-${i}`} onClick={() => answer(i as 0 | 1)}>{label}</button>)}
    {why && <p role="alert">{why}</p>}
  </section>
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
      <Interview it={it} />
      <button type="button" className="ue-button" data-main onClick={onClose}>{WORDS.radio.off}</button>
    </Sheet>
  )
}
