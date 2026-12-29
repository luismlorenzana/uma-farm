// Plays a scene's `battle` step: her opening, or a chapter's fight in as many parts as it has. It reads who's there from the pack,
// and the save has the rest, so closing the game in the middle loses nothing.
import * as rpg from '@farm/rules/battle'
import { fill, type Library, type Player } from '@luismlorenzana/uma-engine'
import { Picture, useGame, type StoryBattleProps } from '@luismlorenzana/uma-engine/react'
import { isStreet } from '@farm/rules/road'
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { readCast, type Cast } from './cast'
import { TableProvider, type Table } from './host'
import { readLines, type Lines } from './lines'
import { Meeting } from './Meeting'
import { hollowSound } from './sound'
import { VARIABLES } from './theme'
import { WORDS } from './words'

/** One story's fight, ready: who goes down, what's there, and everything they might say. */
interface Ready { five: readonly string[]; parts: rpg.StoryFight[]; cast: Cast; lines: Lines }
/** A chapter's fight is `<chapter>/road` or `<chapter>/objective`, and the chapter says whose it is. */
async function readStory(library: Library, encounter: string, heroine: string | undefined, player: Player | undefined, title: string): Promise<Ready> {
  const chapter = (await library.find(encounter.split('/').slice(0, -1).join('/'), 'chapter').catch(() => undefined))?.data
  const party = !chapter && heroine && encounter !== 'opening' ? (await library.person(heroine))?.party : undefined
  const five = chapter?.cast.length ? chapter.cast : party !== undefined ? (await library.find(`party/${party}`, 'party'))?.data.members ?? [heroine!] : heroine ? [heroine] : []
  const foes = encounter.endsWith('/road') ? [] : chapter?.foes ?? [], cast = await readCast(library, five.slice(0, 5), foes)
  const named = foes.flatMap((slot): rpg.Named[] => { const rival = cast.rival(slot); return rival ? [{ slot, ...rival.sheet }] : [] })
  if (!five.length) throw new Error(`Nobody goes down for ${encounter}`)
  const say = (line: string) => (player ? fill(line, player, { title }) : line)
  return { five: five.slice(0, 5), parts: rpg.meetingsOf(encounter, named), cast, lines: await readLines(library, five.slice(0, 5), foes, say) }
}

/** A city's street is won by day, by talking: a bout, never a fight (docs/night.md, "A bout by day"). */
const Bout = lazy(() => import('../road/Bout'))
export default function StoryBattle(props: StoryBattleProps) {
  return isStreet(props.encounter) ? <Suspense fallback={<div className="ue-wait" role="status"><i /></div>}><Bout {...props} /></Suspense> : <InTheHollow {...props} />
}

function InTheHollow({ encounter, heroine, onDone }: StoryBattleProps) {
  const { library, session, state, settings, send, sound, config, go } = useGame(), [ready, setReady] = useState<Ready>(), [seed] = useState(() => 1 + Math.floor(Math.random() * 2 ** 30)), told = useRef(false), [failed, setFailed] = useState(false), [attempt, setAttempt] = useState(0)
  const mine = state<rpg.RpgState>('rpg') ?? rpg.startRpg()
  // Everybody has an opening, and a chapter's fight already says whose it is.
  const of = encounter === 'opening' ? `heroine/${heroine ?? 'anyone'}/opening` : encounter
  useEffect(() => {
    let live = true
    setFailed(false)
    readStory(library, encounter, heroine, session.view().save?.player, config.words.office).then((read) => { if (live) setReady(read) }, (error: unknown) => { console.warn('Reading a fight:', error); if (live) setFailed(true) })
    return () => { live = false }
  }, [library, session, encounter, heroine, config, attempt])

  const table = useMemo<Table | null>(() => !ready ? null : {
    state: mine, still: settings.still, sound: hollowSound(sound), cast: ready.cast, lines: ready.lines,
    // To the title, as any scene is left: from the day, a scene that's open would bring you straight back.
    leave: () => go(''),
    face: (id, down) => <Picture slot={{ kind: 'expression', subject: id, look: 'combat', mood: down ? 'sad' : 'determined' }} />,
    send(command) {
      const reply = send(command)
      // The state as it is now, not as it was when this was drawn.
      return reply.ok ? { ok: true, state: session.view().save!.state.rpg as rpg.RpgState } : { ok: false, why: reply.reason }
    },
  }, [ready, mine, settings.still, sound, send, session, go])

  // Which part it's on. A part that's won and put away stays won.
  const done = mine.front?.id === of ? mine.front.won : 0, part = ready?.parts[Math.min(done, ready.parts.length - 1)]
  const begin = useCallback(() => {
    if (!ready || !part || !table) return
    const { state: now } = table
    if (now.fight?.of === of) return
    const first = part.encounter === 'first', heroes = ready.five.map((id) => { const { sheet } = ready.cast.fighter(id); return first ? rpg.aloneOf(id, sheet) : rpg.readyFor(now, id, sheet) })
    table.send({ type: 'rpg/begin', of, order: {
      party: [...ready.five], bonds: [], encounter: part.encounter, seed: seed + done, rank: rpg.rankOf(now), heroes,
      panes: rpg.lanternPanes(now, { heroes, meeting: (part.leads ?? []).map((lead) => lead.coven) }),
      ...(part.leads && { leads: part.leads }), ...(part.light && { light: { now: part.light, most: part.light } }),
    } })
  }, [ready, part, table, of, seed, done])
  // Every part was won, and the game closed before the scene heard.
  const won = !!ready && done >= ready.parts.length && mine.fight?.of !== of, tell = (report: rpg.BattleReport) => { if (!told.current) { told.current = true; onDone(report) } }
  useEffect(() => { if (won) tell({ encounter, won: true, fought: [...ready.five], barSpent: {}, moments: [] }) }, [won])  // eslint-disable-line react-hooks/exhaustive-deps -- once
  if (failed) return <div className="hw" data-hollow data-ready style={VARIABLES as CSSProperties}><section className="hw-card hw-card-lost"><h2>{WORDS.failed}</h2><div><button type="button" className="hw-command hw-on" onClick={() => setAttempt(attempt + 1)}><span>{WORDS.lost.again}</span></button><button type="button" className="hw-command" onClick={() => go('')}><span>{WORDS.lost.later}</span></button></div></section></div>
  if (!table || !ready || !part || won) return <div className="hw" data-hollow><div className="hw-cover" /></div>
  const more = ready.parts.length - done > 1
  return <TableProvider value={table}><Meeting key={done} begin={begin} more={more} onDone={(report) => { if (!report.won || !more) tell(report) }} /></TableProvider>
}
