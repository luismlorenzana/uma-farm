// The well in your yard: the crossing (docs/night.md, "Going down"). Shut until a team has had its party chat, only a well by day,
// and one night an evening. Before you go down you choose who comes, how hard, and whether easy fights rush.
import * as rpg from '@farm/rules/battle'
import type { Party, StoryState } from '@luismlorenzana/uma-engine'
import { useGame } from '@luismlorenzana/uma-engine/react'
import type { LifeState } from '@luismlorenzana/uma-life'
import { useEffect, useState } from 'react'
import { readCast } from '../battle/cast'
import { GLASS } from '../battle/theme'
import { WORDS as BATTLE } from '../battle/words'
import { isLanternNight, type Lower, type Town } from '../days/projects'
import { LostMark } from './marks'
import { nightSeed, streetLine, teamsReady } from './team'
import { WORDS as W } from './words'

export default function Well() {
  const { library, state, send, go, person, place } = useGame(), life = state<LifeState>('life'), story = state<StoryState>('story'), mine = state<rpg.RpgState>('rpg') ?? rpg.startRpg()
  const [teams, setTeams] = useState<Party[]>(), [team, setTeam] = useState<number>(), [line, setLine] = useState<string>(), [going, setGoing] = useState(false), [why, setWhy] = useState<string>(), [from, setFrom] = useState<number>(), [deep, setDeep] = useState(false)
  useEffect(() => {
    let live = true
    void teamsReady(library, story).then((found) => { if (live) setTeams(found) }, () => { if (live) setTeams([]) })
    return () => { live = false }
  }, [library, story?.played.length])  // eslint-disable-line react-hooks/exhaustive-deps -- only a scene that ended opens the well
  useEffect(() => { let live = true; if (life) void streetLine(library, life.day).then((found) => { if (live) setLine(found) }); return () => { live = false } }, [library, life?.day])  // eslint-disable-line react-hooks/exhaustive-deps -- once a day
  const set = (change: Omit<Extract<rpg.RpgCommand, { type: 'rpg/setting' }>, 'type'>) => { const command: rpg.RpgCommand = { type: 'rpg/setting', ...change }; send(command) }
  const chosen = teams?.find((one) => one.number === team) ?? teams?.[0], setting = mine.setting ?? {}, name = (id: string) => person(id)?.short ?? person(id)?.name.split(' ')[0] ?? ''

  const down = async () => {
    if (!chosen || !life || going) return
    setGoing(true); setWhy(undefined)
    try {
      const five = chosen.members.slice(0, 5), cast = await readCast(library, five)
      const command: rpg.RpgCommand = { type: 'rpg/night', order: { party: [...five], bonds: [], seed: nightSeed(life.seed, life.day), heroes: five.map((id) => rpg.readyFor(mine, id, cast.fighter(id).sheet)) }, ...(deep ? { region: 'deep' as const } : from !== undefined && { from }) }, reply = send(command)
      if (!reply.ok) setWhy(reply.reason)
    } catch { setWhy(W.well.failed) }
    setGoing(false)
  }
  const square = rpg.squareTonight(nightSeed(life?.seed ?? 0, life?.day ?? 0), rpg.rankOf(mine), mine.lastSquare)
  // What goes down in the lantern tonight: as you chose it at home, or packed for whoever waits in the heart (HR18).
  const [colours, setColours] = useState<rpg.Element[]>([]), five = chosen?.members.slice(0, 5) ?? []
  useEffect(() => { let live = true; if (five.length) void readCast(library, five).then((cast) => { if (live) setColours(five.map((id) => cast.fighter(id).sheet.element)) }, () => undefined); return () => { live = false } }, [library, five.join()])  // eslint-disable-line react-hooks/exhaustive-deps -- by who comes down
  const waiting = deep ? rpg.holderOf('deep', mine.mirrors?.deep ?? 0)?.coven : square.coven
  const tonight = rpg.lanternPanes(mine, { heroes: colours.map((element) => ({ element })), meeting: waiting ? [waiting] : [] })
  const paneName = (pane: rpg.Pane) => [BATTLE.cut[rpg.cutOf(pane)], GLASS[rpg.elementOf(pane)].name].filter(Boolean).join(' ')
  const carried = <p className="nw-packed">{tonight.length ? `${W.well.packed(tonight.map(paneName).join(', '))}, ${mine.held ? W.well.chosen : W.well.itself}` : W.well.noGlass}
    {' '}<button type="button" className="ue-button" data-do="glass" onClick={() => go('city/house/glass')}>{W.well.glass}</button></p>
  const shut = !teams ? null : !teams.length ? W.well.shut : life?.part !== 'evening' ? W.well.day : mine.lastNight === life.day ? W.well.tomorrow : null
  // The day's errands for tonight (docs/night.md, "The night's extras"): a street lamp mended, one a day, and supper packed.
  const errand = (command: rpg.RpgCommand) => { const reply = send(command); if (!reply.ok) setWhy(reply.reason) }
  const today = life?.day, mended = mine.mended ?? [], packed = mine.packed !== undefined && mine.packed === today
  // Lantern night (docs/city.md): after dusk, your light lowered into the well, beside whoever went to the festival with you.
  const town = life as Town | undefined, lantern = !!town && isLanternNight(town) && town.part === 'evening' && !town.fair, lowered = town?.lantern?.lowered === today
  const beside = lowered ? town!.lantern!.with.map(name).filter(Boolean).join(', ') : ''
  const lower = () => { const command: Lower = { type: 'life/lower' }, reply = send(command); if (!reply.ok) setWhy(reply.reason) }
  const lanternNight = lantern && <section className="nw-day nw-lantern" aria-label={W.lantern.title}>
    <h3>{W.lantern.title}</h3>
    {lowered ? <p role="status">{W.lantern.lowered}{beside && ` ${W.lantern.beside(beside)}`}</p> : <><p>{W.lantern.note}</p>
      <button type="button" className="ue-button" data-do="lower" onClick={lower}>{W.lantern.lower}</button></>}
  </section>
  const errands = !!teams?.length && <section className="nw-day" aria-label={W.day.title}>
    <h3>{W.day.lamps}</h3>
    <div className="nw-choose">{[0, 1, 2].map((street) => <button key={street} type="button" className="ue-button" data-mend={street} disabled={mended.includes(street) || mine.mendedOn === today} onClick={() => errand({ type: 'rpg/mend', street })}>{mended.includes(street) ? `${W.day.lamp(street)} · ${W.day.mended}` : W.day.lamp(street)}</button>)}</div>
    <button type="button" className="ue-button" data-do="pack" disabled={packed} onClick={() => errand({ type: 'rpg/pack' })}>{packed ? W.day.packed : W.day.supper}</button>
  </section>
  return <section className="ue-pick fm-paper nw-well">
    <header><button type="button" className="ue-button" onClick={() => go('city/yard')}>{W.well.back}</button><h2>{W.well.title}</h2></header>
    <article>
      {lanternNight}
      {/* The pack's street line, by day and in the evening alike (docs/night.md, "Going down"). With none, nothing. */}
      {teams && line && <p className="nw-street-line">{line}</p>}
      {!teams ? <div className="ue-wait" role="status"><i /></div> : shut ? <><p role="status">{shut}</p>{errands}{why && <p role="alert">{why}</p>}</> : <>
        {/* Tonight's list: three things, and which street each might be on (HR6). */}
        <ul className="nw-tonight" aria-label={W.list}>{rpg.LOST.map((one, street) => <li key={one}><LostMark one={one} />{W.well.onStreet(W.lost[one], street)}</li>)}</ul>
        {/* Who waits in the square tonight, by her colour, so you can bring the five who answer her (docs/night.md). */}
        {life && (deep ? (() => { const queen = rpg.holderOf('deep', mine.mirrors?.deep ?? 0)!; return <p className="nw-square" data-coven={queen.coven}><i style={{ color: GLASS[queen.coven].hue }} aria-hidden>◆</i> {W.well.queen(GLASS[queen.coven].name)}</p> })()
          : <p className="nw-square" data-coven={square.coven}><i style={{ color: GLASS[square.coven].hue }} aria-hidden>◆</i> {W.well.square(GLASS[square.coven].name, square.rank === 'herald')}</p>)}
        {errands}
        {carried}
        {teams.length > 1 && <fieldset className="nw-choose"><legend>{W.well.team}</legend>{teams.map((one) => <button key={one.number} type="button" className="ue-button" aria-pressed={one.number === chosen?.number} onClick={() => setTeam(one.number)}>{one.name ?? one.members.slice(0, 2).map(name).join(', ')}</button>)}</fieldset>}
        {teams.length === 1 && chosen && <p className="nw-five">{chosen.members.slice(0, 5).map(name).join(' · ')}</p>}
        <fieldset className="nw-choose"><legend>{W.well.how}</legend>{(['stroll', 'normal', 'hard'] as const).map((one) => <button key={one} type="button" className="ue-button" data-how={one} aria-pressed={(setting.difficulty ?? 'normal') === one} onClick={() => set({ difficulty: one })}>{W.difficulty[one]}</button>)}</fieldset>
        {/* The deep opens once every city's mirror is clear (docs/night.md, "The deep"). */}
        {rpg.deepOpen(mine.mirrors) && <fieldset className="nw-choose"><legend>{W.well.where}</legend>
          {/* The pack names the way down to each (`place/hollow-<region>/way`); until it does, the game's own words. */}
          <button type="button" className="ue-button" aria-pressed={!deep} onClick={() => setDeep(false)}>{place(rpg.placeOf('well', 'way'))?.name ?? W.well.crossing}</button>
          <button type="button" className="ue-button" data-where="deep" aria-pressed={deep} onClick={() => setDeep(true)}>{place(rpg.placeOf('deep', 'way'))?.name ?? W.well.deep}</button></fieldset>}
        {!deep && mended.length > 0 && <fieldset className="nw-choose"><legend>{W.day.ride}</legend>
          <button type="button" className="ue-button" aria-pressed={from === undefined} onClick={() => setFrom(undefined)}>{W.day.well}</button>
          {mended.map((street) => <button key={street} type="button" className="ue-button" data-ride={street} aria-pressed={from === street} onClick={() => setFrom(street)}>{W.day.at(street)}</button>)}</fieldset>}
        {rpg.hadANight(mine) && <fieldset className="nw-choose"><legend>{W.well.rush}</legend>{([true, false] as const).map((on) => <button key={String(on)} type="button" className="ue-button" aria-pressed={!!setting.rush === on} onClick={() => set({ rush: on })}>{on ? W.well.on : W.well.off}</button>)}</fieldset>}
        {why && <p role="alert">{why}</p>}
        <button type="button" className="ue-button" data-main data-do="down" disabled={going} onClick={() => void down()}>{going ? W.well.reading : W.well.down}</button>
      </>}
    </article>
  </section>
}
