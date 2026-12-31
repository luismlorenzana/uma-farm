// Plays a scene's `battle` step: her opening, or a chapter's fight in as many parts as it has. It reads who's there from the pack,
// and the save has the rest, so closing the game in the middle loses nothing.
import * as rpg from '@farm/rules/battle'
import { fill, type Library, type Player, type StoryState } from '@luismlorenzana/uma-engine'
import { Picture, useGame, type StoryBattleProps } from '@luismlorenzana/uma-engine/react'
import { isStreet } from '@farm/rules/road'
import { readiness, type StoresView } from '@farm/rules/world'
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { FINALE, finaleFronts, pairFront, PAIR_FREE, teamsHome } from '../road/arc'
import { mirrorOf } from '../road/mirror'
import { readCast, type Cast } from './cast'
import { TableProvider, useTable, type Table } from './host'
import { readLines, type Lines } from './lines'
import { Meeting } from './Meeting'
import { usePictures } from './pictures'
import { hollowSound } from './sound'
import { VARIABLES } from './theme'
import { WORDS } from './words'

/** One story's fight, ready: who goes down, what's there, and everything they might say. A city's op has a second front too. */
interface Ready { five: readonly string[]; parts: rpg.StoryFight[]; cast: Cast; lines: Lines; second?: readonly string[]; region?: rpg.RegionId
  /** Every team that could hold an op's second front, the most free first, each with its name (docs/op.md). */
  teams?: readonly { name?: string; members: readonly string[] }[] }
/** A city's op objective: two fronts (docs/op.md). */
const OP = /^home\/([^/]+)\/op\/objective$/
/** A city's node: its two Queens, one after the other (the battle spec's IV). */
const NODE = /^home\/([^/]+)\/node\/[^/]+$/
/** Who could hold the op's second front: the city's teams you've sat down with, each without whoever's on the first front, the
 * most free first and the pack's order on a tie (docs/op.md, "The second front, held by three teams"). */
async function secondFronts(library: Library, story: StoryState | undefined, city: string, first: readonly string[]): Promise<{ name?: string; members: string[] }[]> {
  return frontsFrom(await teamsHome(library, story, city), first)
}
/** The teams that could hold the second front, from the city's: each without anybody on the first front, five at most, nobody left
 * out, the most free first and the pack's order on a tie. */
export function frontsFrom(teams: readonly { name?: string; members: readonly string[] }[], first: readonly string[]): { name?: string; members: string[] }[] {
  const free = teams.map((team) => ({ ...(team.name && { name: team.name }), members: team.members.filter((id) => !first.includes(id)).slice(0, 5) }))
  return free.filter((team) => team.members.length).map((team, i) => ({ team, i })).sort((a, b) => b.team.members.length - a.team.members.length || a.i - b.i).map(({ team }) => team)
}
/** A chapter's fight is `<chapter>/road` or `<chapter>/objective`, and the chapter says whose it is. */
async function readStory(library: Library, encounter: string, heroine: string | undefined, player: Player | undefined, title: string, story: StoryState | undefined): Promise<Ready> {
  const chapter = (await library.find(encounter.split('/').slice(0, -1).join('/'), 'chapter').catch(() => undefined))?.data
  const party = !chapter && heroine && encounter !== 'opening' ? (await library.person(heroine))?.party : undefined
  const five = (chapter?.cast.length ? chapter.cast : party !== undefined ? (await library.find(`party/${party}`, 'party'))?.data.members ?? [heroine!] : heroine ? [heroine] : []).slice(0, 5)
  // A city's op is fought in its own mirror (docs/night.md, "The regions").
  const city = OP.exec(encounter)?.[1], pair = PAIR_FREE.test(encounter) ? await pairFront(library, five) : undefined
  const finale = FINALE.test(encounter)
  const teams = city ? await secondFronts(library, story, city, five) : pair ? pair.teams : finale ? await finaleFronts(library, story, five) : [], second = teams[0]?.members ?? []
  // A city's node is fought in its own mirror too (docs/night.md, "A city's arc"); the finale in the deep (docs/story.md).
  const where = city ?? pair?.city ?? NODE.exec(encounter)?.[1], region = finale ? 'deep' as const : where ? await mirrorOf(library, where) : undefined
  const everyone = [...five, ...teams.flatMap((team) => team.members)]
  const foes = encounter.endsWith('/road') ? [] : chapter?.foes ?? [], cast = await readCast(library, everyone, foes)
  const named = foes.flatMap((slot): rpg.Named[] => { const rival = cast.rival(slot); return rival ? [{ slot, ...rival.sheet }] : [] })
  if (!five.length) throw new Error(`Nobody goes down for ${encounter}`)
  const say = (line: string) => (player ? fill(line, player, { title }) : line)
  return { five, parts: rpg.meetingsOf(encounter, named), cast, lines: await readLines(library, everyone, foes, say), ...(second.length && { second, teams }), ...(region && { region }) }
}

/** A city's street is won by day, by talking: a bout, never a fight (docs/night.md, "A bout by day"). */
const Bout = lazy(() => import('../road/Bout'))
export default function StoryBattle(props: StoryBattleProps) {
  return isStreet(props.encounter) ? <Suspense fallback={<div className="ue-wait" role="status"><i /></div>}><Bout {...props} /></Suspense> : <InTheHollow {...props} />
}

function InTheHollow({ encounter, heroine, onDone }: StoryBattleProps) {
  const { library, session, state, settings, send, sound, config, go } = useGame(), pictures = usePictures(), [ready, setReady] = useState<Ready>(), [seed] = useState(() => 1 + Math.floor(Math.random() * 2 ** 30)), told = useRef(false), [failed, setFailed] = useState(false), [attempt, setAttempt] = useState(0), [chosen, choose] = useState<string[][]>()
  const mine = state<rpg.RpgState>('rpg') ?? rpg.startRpg()
  // Everybody has an opening, and a chapter's fight already says whose it is.
  const of = encounter === 'opening' ? `heroine/${heroine ?? 'anyone'}/opening` : encounter
  useEffect(() => {
    let live = true
    setFailed(false)
    readStory(library, encounter, heroine, session.view().save?.player, config.words.office, session.view().save?.state.story as StoryState | undefined).then((read) => { if (live) setReady(read) }, (error: unknown) => { console.warn('Reading a fight:', error); if (live) setFailed(true) })
    return () => { live = false }
  }, [library, session, encounter, heroine, config, attempt])

  const table = useMemo<Table | null>(() => !ready ? null : {
    state: mine, still: settings.still, sound: hollowSound(sound), cast: ready.cast, lines: ready.lines,
    // To the title, as any scene is left: from the day, a scene that's open would bring you straight back. On an op's second
    // front, it's back to the first.
    leave: () => { if ((session.view().save?.state.rpg as rpg.RpgState | undefined)?.op?.at === 1) send({ type: 'rpg/leave' }); else go('') },
    face: (id, down) => <Picture slot={{ kind: 'expression', subject: id, look: 'combat', mood: down ? 'sad' : 'determined' }} />,
    ...pictures,
    send(command) {
      const reply = send(command)
      // The state as it is now, not as it was when this was drawn.
      return reply.ok ? { ok: true, state: session.view().save!.state.rpg as rpg.RpgState } : { ok: false, why: reply.reason }
    },
  }, [ready, mine, settings.still, sound, send, session, go, pictures])

  // Which part it's on. A part that's won and put away stays won.
  const done = mine.front?.id === of ? mine.front.won : 0, part = ready?.parts[Math.min(done, ready.parts.length - 1)]
  const begin = useCallback(() => {
    if (!ready || !part || !table) return
    const { state: now } = table
    if (now.fight?.of === of) return
    const first = part.encounter === 'first', heroes = ready.five.map((id) => { const { sheet } = ready.cast.fighter(id); return first ? rpg.aloneOf(id, sheet) : rpg.readyFor(now, id, sheet) })
    // In a city's mirror its lost things are that region's kinds. A story's own fight is at your lantern's own rank, though: the
    // story says when you get there, and no rank should wall it off (docs/night.md, "The regions").
    const region = ready.region
    const order: rpg.Order = {
      party: [...ready.five], bonds: [], encounter: part.encounter, seed: seed + done, rank: rpg.rankOf(now), heroes, ...(region && { region }),
      panes: rpg.lanternPanes(now, { heroes, meeting: (part.leads ?? []).map((lead) => lead.coven) }),
      ...(part.leads && { leads: part.leads }), ...(part.light && { light: { now: part.light, most: part.light } }), ...(part.tune && { tune: part.tune }),
    }
    if (!ready.second) { table.send({ type: 'rpg/begin', of, order }); return }
    // A city's op: the Leaders against her, and your team against her hollowborn (docs/op.md). With no named foe in the pack, it's
    // the rules' own coven woman.
    // Up to three teams, in the order you chose: the first holds it, and each after steps in against the next wave.
    const holding = (chosen ?? [ready.second]).slice(0, 3), wave = (team: readonly string[], n: number): rpg.Order => ({ party: [...team], bonds: [], encounter: rpg.NUMBERS.op.second, seed: seed + done + 1 + n, rank: rpg.rankOf(now), ...(region && { region }), heroes: team.map((id) => rpg.readyFor(now, id, ready.cast.fighter(id).sheet)), panes: order.panes ?? [] })
    const [team, ...later] = holding.map(wave)
    // The city's readiness before its op (docs/city.md, "Upkeep"): each store kept up adds to the op's one Light.
    const lit = rpg.NUMBERS.op.light + readiness(session.view().save?.state.stores as StoresView | undefined).light
    table.send({ type: 'rpg/op', of, first: { ...order, ...(!part.leads && { encounter: 'masks' }), light: { now: lit, most: lit } }, second: team!, ...(later.length && { more: later }) })
  }, [ready, part, table, of, seed, done, chosen])
  // Every part was won, and the game closed before the scene heard.
  const won = !!ready && done >= ready.parts.length && mine.fight?.of !== of, tell = (report: rpg.BattleReport) => { if (!told.current) { told.current = true; onDone(report) } }
  useEffect(() => { if (won) tell({ encounter, won: true, fought: [...ready.five], barSpent: {}, moments: [] }) }, [won])  // eslint-disable-line react-hooks/exhaustive-deps -- once
  if (failed) return <div className="hw" data-hollow data-ready style={VARIABLES as CSSProperties}><section className="hw-card hw-card-lost"><h2>{WORDS.failed}</h2><div><button type="button" className="hw-command hw-on" onClick={() => setAttempt(attempt + 1)}><span>{WORDS.lost.again}</span></button><button type="button" className="hw-command" onClick={() => go('')}><span>{WORDS.lost.later}</span></button></div></section></div>
  if (!table || !ready || !part || won) return <div className="hw" data-hollow><div className="hw-cover" /></div>
  // More than one team could hold the second front: you choose which, and in what order, before the op begins.
  if (ready.teams && ready.teams.length > 1 && !chosen && mine.fight?.of !== of) return <TeamChooser teams={ready.teams} cast={ready.cast} onChoose={choose} />
  const more = ready.parts.length - done > 1
  // On an op, putting a front away only carries the lantern to the other: the scene hears once she's freed, or once it's lost.
  const going = () => !!(session.view().save?.state.rpg as rpg.RpgState | undefined)?.op
  return <TableProvider value={table}>
    <Meeting key={`${done}:${mine.op?.at ?? 0}`} begin={begin} more={more} region={ready.region} onDone={(report) => { if (going()) return; if (!report.won || !more) tell(report) }} />
    {mine.op && mine.fight && <Fronts op={mine.op} fight={mine.fight.now} leaders={ready.five} onCarry={() => table.send({ type: 'rpg/carry' })} />}
  </TableProvider>
}

/** Who holds the second front, and in what order (docs/op.md): tap teams in the order they'll go, up to three. */
export function TeamChooser({ teams, cast, onChoose }: { teams: NonNullable<Ready['teams']>; cast: Cast; onChoose: (order: string[][]) => void }) {
  const [order, setOrder] = useState<number[]>(teams.slice(0, 3).map((_, i) => i))
  const label = (i: number) => teams[i]!.name ?? teams[i]!.members.map((id) => cast.fighter(id).name).join(', ')
  const toggle = (i: number) => setOrder(order.includes(i) ? order.filter((one) => one !== i) : order.length < 3 ? [...order, i] : order)
  return <div className="hw" data-hollow data-ready style={VARIABLES as CSSProperties}><section className="hw-card hw-teams" aria-label={WORDS.op.choose}>
    <h2>{WORDS.op.choose}</h2><p>{WORDS.op.chooseNote}</p>
    <ol>{teams.map((team, i) => <li key={i}><button type="button" className="hw-command" aria-pressed={order.includes(i)} data-team={i} onClick={() => toggle(i)}><span>{order.includes(i) ? `${order.indexOf(i) + 1} · ` : ''}{label(i)}</span><small>{team.members.length}</small></button></li>)}</ol>
    <div><button type="button" className="hw-command hw-on" data-do="begin" disabled={!order.length} onClick={() => onChoose(order.map((i) => [...teams[i]!.members]))}><span>{WORDS.op.begin}</span></button></div>
  </section></div>
}

/** Where the lantern is on a city's op, the Light both fronts share, and the way to the other front (docs/op.md). */
export function Fronts({ op, fight, leaders, onCarry }: { op: rpg.Op; fight: rpg.Fight; leaders: readonly string[]; onCarry: () => void }) {
  const { cast } = useTable(), names = (ids: readonly string[]) => ids.map((id) => cast.fighter(id).name).join(', ')
  const away = op.away.now, fronts = op.at === 0 ? [fight, away] : [away, fight], state = (one: rpg.Fight) => (one.over === 'won' ? WORDS.op.held : one.over === 'lost' ? WORDS.op.fallen : null)
  // Whoever's on the second front now: the wave that's on, of all of them.
  const team = fronts[1]!.heroes.map((one) => one.id), waves = rpg.wavesOf(op), wave = waves - (op.waves?.length ?? 0)
  return <nav className="hw-fronts" aria-label={WORDS.op.title} data-at={op.at}>
    {[WORDS.op.leaders, WORDS.op.team].map((title, i) => <span key={title} data-here={op.at === i || undefined} title={names(i ? team : leaders)}><b>{title}</b>{i === 1 && <small className="hw-fronts-who">{names(team)}</small>}{i === 1 && waves > 1 && <small>{WORDS.op.wave(wave, waves)}</small>}{state(fronts[i]!) && <small>{state(fronts[i]!)}</small>}{op.at === i && <small>{WORDS.op.here}</small>}</span>)}
    {op.cut && <small className="hw-fronts-cut">{WORDS.op.cut}</small>}
    <button type="button" className="hw-command" data-do="carry" disabled={!rpg.mayCarry(fight) || rpg.opWon({ ...op.away, now: fight }, op)} onClick={onCarry}><span>{WORDS.op.carry}</span></button>
  </nav>
}
