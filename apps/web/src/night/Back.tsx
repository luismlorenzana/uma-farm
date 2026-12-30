// The day after a night (docs/night.md, "Lost things, and the Lost"): whoever carried a thing home gives it back to whoever lost it,
// and tells you how it went. It costs no visit and no part of the day.
import * as rpg from '@farm/rules/battle'
import { fill, type Library } from '@luismlorenzana/uma-engine'
import { Picture, useGame } from '@luismlorenzana/uma-engine/react'
import { seasonalLook, type LifeState } from '@luismlorenzana/uma-life'
import { useEffect, useState } from 'react'
import { LostMark } from './marks'
import { waiting } from './team'
import { WORDS as W } from './words'

/** Her words, from the pack's `back/<thing>/<n>`, one set a day; or the game's own plain line. */
async function readBack(library: Library, thing: rpg.Lost, day: number): Promise<{ say: boolean; line: string }[] | undefined> {
  const rows = (await library.list(`back/${thing}`).catch(() => [])).filter((row) => row.kind === 'scene').sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }))
  const row = rows[day % (rows.length || 1)]
  const scene = row && (await library.find(row.id, 'scene').catch(() => undefined))?.data
  if (!scene) return undefined
  const lines = scene.steps.flatMap((step) => ('narrate' in step && typeof step.narrate === 'string' ? [{ say: false, line: step.narrate }] : 'line' in step && typeof step.line === 'string' ? [{ say: true, line: step.line }] : []))
  return lines.length ? lines : undefined
}

export default function Back() {
  const { state, send, go, library, person, session, config } = useGame(), mine = state<rpg.RpgState>('rpg'), life = state<LifeState>('life')
  const one = waiting(mine, life?.day)[0], [lines, setLines] = useState<{ say: boolean; line: string }[]>(), [why, setWhy] = useState<string>()
  useEffect(() => {
    let live = true
    setLines(undefined)
    if (one && life) void readBack(library, one.id, life.day).then((found) => { if (live) setLines(found ?? [{ say: true, line: W.back.says[one.id] }]) }, () => { if (live) setLines([{ say: true, line: W.back.says[one.id] }]) })
    return () => { live = false }
  }, [library, one?.id, one?.day, life?.day])  // eslint-disable-line react-hooks/exhaustive-deps -- the thing, not the object
  useEffect(() => { if (!one && life) go('home') }, [one, life, go])
  if (!one || !life) return <div className="ue-wait" role="status"><i /></div>
  const who = person(one.by), name = who?.short ?? who?.name.split(' ')[0] ?? '', player = session.view().save?.player
  const say = (line: string) => { const named = line.replaceAll('{who}', name); return player ? fill(named, player, { title: config.words.office }) : named }
  const give = () => { const command: rpg.RpgCommand = { type: 'rpg/return', id: one.id }, reply = send(command); if (reply.ok) go('home'); else setWhy(reply.reason) }
  return <section className="ue-pick fm-paper nw-back">
    <header><button type="button" className="ue-button" onClick={() => go('home')}>{W.back.later}</button><h2>{W.back.title}</h2></header>
    <article>
      <div className="nw-back-who"><Picture slot={{ kind: 'expression', subject: one.by, look: seasonalLook(life, one.by), mood: 'happy' }} /><b>{name}</b><span className="nw-back-thing"><LostMark one={one.id} />{W.lost[one.id]}</span></div>
      {lines ? lines.map((one, i) => <p key={i} className={one.say ? 'nw-back-says' : 'nw-back-told'}>{say(one.line)}</p>) : <div className="ue-wait" role="status"><i /></div>}
      {why && <p role="alert">{why}</p>}
      <button type="button" className="ue-button" data-main onClick={give}>{W.back.give}</button>
    </article>
  </section>
}
