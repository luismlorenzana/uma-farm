// A bout by day (docs/night.md, "A bout by day"): a city's street is won by talking. It plays where a street chapter's scene asks for
// its fight, and it's never one: nobody blooms, nobody's hurt, and losing only starts it again.
import * as road from '@farm/rules/road'
import { fill, type Library } from '@luismlorenzana/uma-engine'
import { Picture, useGame, type StoryBattleProps } from '@luismlorenzana/uma-engine/react'
import { bondOf, seasonalLook, type LifeState } from '@luismlorenzana/uma-life'
import { REGIONS, type Element } from '@farm/rules/battle'
import { mirrorOf } from './mirror'
import { useEffect, useState } from 'react'
import './road.css'
import { WORDS as W } from './words'

const ANSWERS = ['kind', 'cheeky', 'plain'] as const
/** What the other side says, by the street's kind and the mood: the pack's `bout/<kind>/<mood>/<n>`, or nothing yet. */
async function readSays(library: Library, kind: road.Kind | null): Promise<Partial<Record<string, string[]>>> {
  if (!kind) return {}
  const rows = (await library.list(`bout/${kind}`).catch(() => [])).sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }))
  const found: Record<string, string[]> = {}
  for (const row of rows) {
    const mood = row.id.split('/')[2], piece = await library.find(row.id, 'line').catch(() => undefined) ?? await library.find(row.id, 'scene').catch(() => undefined)
    const data = piece?.data as { line?: string; steps?: { narrate?: string }[] } | undefined, line = data?.line ?? data?.steps?.[0]?.narrate
    if (mood && line) (found[mood] ??= []).push(line)
  }
  return found
}

export default function Bout({ encounter, onDone }: StoryBattleProps) {
  const { library, state, person, session, config, send } = useGame(), life = state<LifeState>('life')
  const [five, setFive] = useState<string[]>(), [now, setNow] = useState(() => road.bout(encounter, 1 + (life?.day ?? 0))), [who, setWho] = useState<string>(), [says, setSays] = useState<Partial<Record<string, string[]>>>({})
  useEffect(() => {
    let live = true
    const chapter = encounter.split('/').slice(0, -1).join('/')
    void library.find(chapter, 'chapter').then((piece) => { if (live) setFive((piece?.data.cast ?? []).slice(0, 5)) }, () => { if (live) setFive([]) })
    void readSays(library, now.kind).then((found) => { if (live) setSays(found) }, () => undefined)
    return () => { live = false }
  }, [library, encounter])  // eslint-disable-line react-hooks/exhaustive-deps -- once, as it opens
  const name = (id: string) => person(id)?.short ?? person(id)?.name.split(' ')[0] ?? ''
  const mood = road.facing(now), over = road.over(now), last = now.said.at(-1), player = session.view().save?.player
  const line = mood && says[mood]?.[now.said.length % (says[mood]?.length || 1)], said = line && (player ? fill(line, player, { title: config.words.office }) : line)
  const close = (id: string) => (life ? ['friend', 'trusted', 'dating', 'true-love'].includes(bondOf(life, id).tier ?? '') : false)
  const answer = (how: (typeof ANSWERS)[number]) => { if (!who) return; setNow(road.answer(now, who, how)); setWho(undefined) }
  // A street's public face won without a wrong answer: you noticed what its coven's women miss (docs/night.md). Its coven is its
  // half of the city's mirror: the first street the outer coven's, the second the inner's.
  const [coven, setCoven] = useState<Element>(), clean = road.noticedIn(now)
  useEffect(() => {
    let live = true, n = road.streetOf(encounter)
    if (clean && n) void mirrorOf(library, encounter.split('/')[1] ?? '').then((region) => { const one = region && REGIONS[region].covens?.[n! - 1]; if (live && one) setCoven(one) }, () => undefined)
    return () => { live = false }
  }, [clean, library, encounter])
  const done = () => { if (coven) { const command: road.RoadCommand = { type: 'road/notice', coven }; send(command) } onDone({ encounter, won: true, fought: [...five!], barSpent: {}, moments: [] }) }
  if (!five) return <div className="ue-wait" role="status"><i /></div>
  return <section className="ue-pick fm-paper rd-bout" data-over={over ?? undefined}>
    <article>
      <header><h2>{now.kind ? W.kinds[now.kind] : W.onTheWay}</h2><p className="rd-score" aria-label={W.score(road.won(now), now.win)}>{now.moods.map((_, i) => <i key={i} data-right={now.said[i] ? now.said[i]!.right : undefined} />)}</p></header>
      {over === 'won' ? <><p role="status">{W.won}</p>{coven && <p className="rd-noticed">{W.noticed}</p>}<button type="button" className="ue-button" data-main data-do="done" onClick={done}>{W.onward}</button></>
        : over === 'lost' ? <><p role="status">{W.lost}</p><button type="button" className="ue-button" data-main data-do="again" onClick={() => { setNow(road.again(now)); setWho(undefined) }}>{W.again}</button></>
          : <>
            {last && <p className="rd-last" role="status">{last.right ? W.right(name(last.who)) : W.wrong(name(last.who))}</p>}
            <p className="rd-mood" data-mood={mood!}><b>{W.moods[mood!]}</b>{said && <span>{said}</span>}</p>
            {now.kind && <p className="rd-lean">{W.leans(W.moods[road.LEANS[now.kind][0]], W.moods[road.LEANS[now.kind][1]])}</p>}
            <div className="rd-five" role="group" aria-label={W.who}>{five.map((id) => <button key={id} type="button" aria-pressed={who === id} data-who={id} disabled={now.said.some((one) => one.who === id)} onClick={() => setWho(id)}><Picture slot={{ kind: 'expression', subject: id, look: seasonalLook(life, id) }} /><span>{name(id)}</span></button>)}</div>
            {who && <div className="rd-answers" role="group" aria-label={W.how}>{ANSWERS.map((how) => <button key={how} type="button" className="ue-button" data-answer={how} data-nod={(close(who) && road.whisper(mood!) === how) || undefined} onClick={() => answer(how)}>{W.answers[how]}{close(who) && road.whisper(mood!) === how && <small>{W.nods(name(who))}</small>}</button>)}</div>}
          </>}
    </article>
  </section>
}
