import { useContext, useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { FARM_COMBAT_OUTFITS, activeNode, beginHollow, canFullBloom, chapterAccess, chapterPrerequisites, fighterPreview, freeLot, homeIntroductionComplete, hollowIntent, hollowStep,
  lanternwellReturnPath, LANTERNWELL_COMMAND_VERSION, OPPOSED_ELEMENT,
  type ChapterNode, type ChapterReceipt, type ChapterRun, type LanternwellChapter } from '@farm/domain'
import { LanternwellPause, useLanternwellGame, type GameContextValue } from './GameContext'
import { areaHref, chapterFilter, chapterHref, chapterTitle, tabHref, personHref, type CatalogIndex } from './model'

import { chapterVisual, seasonalPortrait, StandardBackdrop, StandardPicture, StandardPortrait } from './Presentation'
import { FrontPrepare } from './FrontPrepare'

function destination(game: GameContextValue, placeId: string, index: CatalogIndex) {
  const place = game.rules.places.get(placeId)
  const area = place && index.areas.get(place.area)
  return place && area ? { place, href: areaHref(area, place.id) } : undefined
}

function FrontBrief({ node, front, run, game }: {
  node: ChapterNode; front: Extract<ChapterNode, { kind: 'encounter' }>; run: ChapterRun; game: GameContextValue
}) {
  const [actorId, selectActor] = useState(front.fighters[0]?.id ?? '')
  const [lotId, selectLot] = useState('')
  const [ration, selectRation] = useState('')
  const { play, rules, pending, send } = game
  const lots = Object.values(play.home.lots).filter(lot => freeLot(lot) > 0)
  const iron = lots.filter(lot => lot.item === 'iron')
  const rations = lots.filter(lot => lot.item === 'ration')
  const selected = iron.find(lot => lot.id === lotId) ?? iron[0]
  const gear = selected?.grade === 2 ? 'charm' : 'blade'
  const owned = play.gear[actorId]?.[gear]
  const label = (id: string) => rules.edition.areas.find(area => area.id === id)?.name ?? id
  return <section className="lw-board-section">
    <h2>{node.kind === 'camp' ? 'Camp' : 'At the breach'} · Front {run.fronts.length + 1}</h2>
    <p className="lw-note">{run.stance === 'guard' ? 'Reinforced lantern' : 'Extra starting Focus'} · {play.fittings} fittings</p>
    <div className="lw-game-grid">{fighterPreview(play, front).map(fighter => <div className="lw-game-card" key={fighter.id}>
      <strong>{rules.people.get(fighter.id)?.name}</strong>
      <span>{fighter.style} · {fighter.hp} HP · {fighter.power} Power · {fighter.guard} opening Guard</span>
    </div>)}</div>
    {node.kind === 'camp' && iron.length > 0 && <div className="lw-action-row">
      <label className="lw-field">Fighter<select value={actorId} onChange={event => selectActor(event.target.value)}>
        {front.fighters.map(fighter => <option key={fighter.id} value={fighter.id}>{rules.people.get(fighter.id)?.name}</option>)}
      </select></label>
      <label className="lw-field">Farm lot<select value={selected?.id} onChange={event => selectLot(event.target.value)}>
        {iron.map(lot => <option key={lot.id} value={lot.id}>{label(lot.farm)} · G{lot.grade} iron · {freeLot(lot)} free</option>)}
      </select></label>
      <button type="button" disabled={pending || !selected || !actorId || owned || play.fittings < 1}
        onClick={() => { if (selected) void send({ kind: 'craft', node: node.id, actor: actorId, lot: selected.id, gear }) }}>
        {owned ? 'Upgrade owned' : gear === 'blade' ? 'Forge blade · +1 Power' : 'Fit charm · +1 Guard'}</button>
    </div>}
    <div className="lw-action-row">
      {rations.length > 0 && <label className="lw-field">Pack a ration<select value={ration} onChange={event => selectRation(event.target.value)}>
        <option value="">None</option>{rations.map(lot => <option key={lot.id} value={lot.id}>{label(lot.farm)} · G{lot.grade}</option>)}
      </select></label>}
      <button type="button" className="lw-primary" disabled={pending}
        onClick={() => void send({ kind: 'deploy', node: node.id, ration: ration || undefined })}>Enter the Hollow</button>
    </div>
  </section>
}

function Hollow({ node, run, game }: {
  node: Extract<ChapterNode, { kind: 'encounter' }>; run: ChapterRun; game: GameContextValue
}) {
  const fight = run.battle?.state
  const [actorId, selectActor] = useState('')
  const [targetId, selectTarget] = useState('')
  if (!fight) return null
  const { rules, send, pending } = game
  const presentation = rules.edition.campaign?.presentation
  const visual = presentation?.fronts.find(binding => binding.chapter === run.chapter && binding.node === node.id)
  const season = seasonalPortrait(game.play.home.turn.day)
  const stage = chapterVisual(presentation, run.chapter, node.id)?.plate
  const standing = fight.fighters.filter(fighter => fighter.health > 0)
  const ready = standing.filter(fighter => !fighter.acted)
  const enemies = fight.enemies.filter(foe => foe.health > 0)
  const actor = ready.find(fighter => fighter.id === actorId) ?? ready[0]
  const guttered = fight.input.preparation ? fight.fighters.filter(fighter => fighter.health === 0) : []
  const target = [...enemies, ...standing, ...guttered, { id: 'lantern' }].find(unit => unit.id === targetId)?.id ?? enemies[0]?.id ?? 'lantern'
  const enemyTarget = enemies.some(enemy => enemy.id === target)
  const allyTarget = target === 'lantern' || standing.some(fighter => fighter.id === target)
  const name = (id: string) => id === 'lantern' ? 'Lantern' : rules.people.get(id)?.name ?? 'Fighter'
  const action = (kind: 'strike' | 'technique' | 'guard' | 'ration' | 'rekindle' | 'duo-bloom') => {
    if (actor) void send({ kind: 'fight', node: node.id, action: { kind, actor: actor.id, target } })
  }
  return <section className="lw-hollow" aria-label="Hollow battlefield">
    <div className="lw-hollow-title">
      <strong>{rules.places.get(node.place)?.name ?? 'Hollow'}</strong>
      <span>Round {fight.round} · {fight.focus} Focus</span>
    </div>
    <StandardBackdrop presentation={presentation} place={node.place} plate={stage} className="lw-encounter-plate"
      consumer={'front-' + node.id} fallbackKey="arena" />
    <div className="lw-hollow-lantern"><strong>{game.identity ? "Lamplighter's lantern" : "Keeper's lantern"}</strong>
      <meter aria-label="Lantern light" value={fight.lantern.health} max={fight.input.lantern} />
      <span>{fight.lantern.health}/{fight.input.lantern} light · {fight.lantern.ward} Guard</span></div>
    <div className="lw-hollow-front">
      <div className="lw-game-grid" aria-label="Fighters">{fight.fighters.map(fighter => <button key={fighter.id} type="button"
        className="lw-game-card" disabled={fighter.acted || !fighter.health || pending} aria-pressed={actor?.id === fighter.id}
        onClick={() => selectActor(fighter.id)}>
        <HollowPortrait presentation={presentation} actor={fighter.id} replacement={visual?.fighters[fighter.id]}
          season={season} lit={fight.lit} awakened={!!(fight.fullBloomUsed || fighter.duoUsed)} />
        <strong>{name(fighter.id)}</strong><span>{fighter.health}/{fighter.hp} HP · {fighter.ward} Guard</span>
        <small>{!fighter.health ? (fight.input.preparation ? 'Guttered' : 'Down') : fighter.acted ? 'Acted' : fighter.element ?? fighter.style}</small>
      </button>)}</div>
      <div className="lw-game-grid" aria-label="Enemies">{fight.enemies.map(enemy => {
        const intent = hollowIntent(fight, enemy)
        return <button key={enemy.id} type="button" className="lw-game-card" disabled={!enemy.health || pending}
          aria-pressed={target === enemy.id} onClick={() => selectTarget(enemy.id)}>
          <StandardPicture presentation={presentation} asset={visual?.foes[enemy.id]} className="lw-foe-portrait"
            consumer={'foe-' + enemy.id} fallback={<span className="lw-schematic-person" aria-hidden="true" data-lw-fallback={'foe-' + enemy.id} />} />
          <strong>{enemy.name}</strong><span>{enemy.health} HP · {enemy.barrier} Shield · Weak to {fight.input.preparation && enemy.element ? OPPOSED_ELEMENT[enemy.element] : enemy.weak}</span>
          <small>{!enemy.health ? 'Defeated' : intent ? enemy.power + ' damage → ' + name(intent) : enemy.dazzled ? 'Dazzled · misses action' : 'Broken · misses action'}</small>
        </button>
      })}</div>
    </div>
    <p className="lw-note" role="status">{fight.last}</p>
    <div className="lw-action-row">
      {fight.result === 'victory' ? <button type="button" className="lw-primary" disabled={pending}
        onClick={() => void send({ kind: 'advance-front', node: node.id })}>Continue after victory</button>
        : fight.result === 'defeat' ? <button type="button" className="lw-primary" disabled={pending}
          onClick={() => void send({ kind: 'retry', node: node.id })}>Retry fixed encounter</button>
          : !fight.lit ? <button type="button" className="lw-primary" disabled={pending}
            onClick={() => void send({ kind: 'fight', node: node.id, action: { kind: 'light' } })}>Light the lantern</button>
            : <>
              <label className="lw-field">Target<select value={target} onChange={event => selectTarget(event.target.value)}>
                {enemies.map(enemy => <option key={enemy.id} value={enemy.id}>{enemy.name}</option>)}
                <option value="lantern">{game.identity ? "Lamplighter's lantern" : "Keeper's lantern"}</option>
                {standing.map(fighter => <option key={fighter.id} value={fighter.id}>{name(fighter.id)}</option>)}
                {guttered.map(fighter => <option key={fighter.id} value={fighter.id}>{name(fighter.id)} · Guttered</option>)}
              </select></label>
              <button type="button" disabled={!actor || pending || !enemyTarget} onClick={() => action('strike')}>Strike</button>
              <button type="button" disabled={!actor || pending || !enemyTarget || fight.focus < 1} onClick={() => action('technique')}>Technique · 1 Focus</button>
              <button type="button" disabled={!actor || pending || !allyTarget} onClick={() => action('guard')}>Guard</button>
              <button type="button" disabled={!actor || pending || !allyTarget || target === 'lantern' || !fight.ration} onClick={() => action('ration')}>Use ration</button>
              {fight.relay && <>
                <button type="button" disabled={pending} onClick={() => void send({
                  kind: 'fight', node: node.id, action: { kind: 'kindle', actor: fight.relay! },
                })}>Kindle · {name(fight.relay)}</button>
                {standing.filter(ally => ally.acted && ally.id !== fight.relay).map(ally => <button type="button"
                  disabled={pending} key={ally.id} onClick={() => void send({
                    kind: 'fight', node: node.id, action: { kind: 'pass-light', actor: fight.relay!, target: ally.id },
                  })}>Pass light to {name(ally.id)}</button>)}
              </>}
              {actor?.duo && !actor.duoUsed && <button type="button" disabled={pending || fight.focus < 2 || !enemyTarget}
                onClick={() => action('duo-bloom')}>Duo Bloom · 2 Focus</button>}
              {actor && canFullBloom(fight) && <button type="button" disabled={pending} onClick={() => void send({
                kind: 'fight', node: node.id, action: { kind: 'full-bloom', actor: actor.id },
              })}>Full Bloom · 2 Focus</button>}
              {guttered.length > 0 && <button type="button" disabled={!actor || pending || fight.focus < 1 || allyTarget || enemyTarget}
                onClick={() => action('rekindle')}>Rekindle · 1 Focus</button>}
            </>}
    </div>
  </section>
}

function HollowPortrait({ presentation, actor, replacement, season, lit, awakened }: {
  presentation: React.ComponentProps<typeof StandardPortrait>['presentation']; actor: string; replacement?: string
  season: ReturnType<typeof seasonalPortrait>; lit: boolean; awakened: boolean
}) {
  const [combat, alternate] = FARM_COMBAT_OUTFITS
  const wardrobe = presentation?.portraits.find(row => row.actor === actor)?.outfits
  const visual = useLanternwellGame()?.visuals
  const current = visual === 'loading' ? undefined : visual?.currentBaseArt?.get(actor)
  const alternateBound = awakened && (!!wardrobe?.[alternate] || !!current?.has(alternate))
  const outfit = alternateBound ? alternate : lit && (wardrobe?.[combat] || current?.has(combat)) ? combat : season
  return <StandardPortrait presentation={presentation} actor={actor} outfit={outfit}
    replacement={alternateBound ? undefined : replacement} consumer={'fighter-' + actor} />
}

function SceneLog({ game, chapter, seen, choices }: {
  game: GameContextValue; chapter: string; seen: readonly string[]; choices: Record<string, string>
}) {
  const script = game.rules.scripts.get(chapter)
  if (!script) return null
  return <details className="lw-log"><summary>Scene log</summary>
    {seen.map(key => {
      const node = script.nodes.find(node => node.id === key)
      if (node?.kind === 'choice' && choices[key]) return <p key={key}>{game.words(node.options.find(option => option.id === choices[key])?.label ?? '')}</p>
      if (node?.kind !== 'scene') return null
      return <div key={key}>{node.lines.map((line, index) => {
        const name = line.speakerLabel ?? (line.speaker && game.rules.people.get(line.speaker)?.name)
        return <p key={index}>{name && <strong>{name} · </strong>}{game.words(line.text)}</p>
      })}</div>
    })}
  </details>
}

function FrontReplay({ front, index }: { front: ChapterReceipt['fronts'][number]; index: number }) {
  const [step, setStep] = useState(0)
  const result = front.actions.slice(0, step).reduce(hollowStep, beginHollow(front.input))
  return <details className="lw-log">
    <summary>Replay front {index + 1}</summary>
    <p>{result.last} · Round {result.round} · {result.lantern.health} light</p>
    <div className="lw-action-row">
      <button type="button" disabled={step === 0} onClick={() => setStep(step - 1)}>Previous move</button>
      <button type="button" disabled={step === front.actions.length} onClick={() => setStep(step + 1)}>Next move</button>
      <span>{step}/{front.actions.length}</span>
    </div>
  </details>
}

export function ChapterJournal({ receipt, game }: { receipt: ChapterReceipt; game: GameContextValue }) {
  return <section className="lw-game-card">
    <strong>Journal · Completed</strong>
    <p>{game.words(receipt.ending)}</p>
    {receipt.fronts.length > 0 && <div>{receipt.fronts.map((front, i) => {
      const result = front.actions.reduce(hollowStep, beginHollow(front.input))
      return <div key={i}><p>Front {i + 1} · {result.round} {result.round === 1 ? 'round' : 'rounds'} · {result.lantern.health} light held</p>
        <FrontReplay front={front} index={i} /></div>
    })}</div>}
    {receipt.followup && <span>{receipt.visited ? 'Home delivery recorded' : 'Lost thing ready for a Home visit'}</span>}
    <SceneLog game={game} chapter={receipt.chapter} seen={receipt.seen} choices={receipt.choices} />
  </section>
}

function Scene({ node, run, game }: { node: Extract<ChapterNode, { kind: 'scene' }>; run: ChapterRun; game: GameContextValue }) {
  const [auto, setAuto] = useState(false)
  const paused = useContext(LanternwellPause)
  const { send, pending } = game
  useEffect(() => {
    if (!auto || pending || paused) return
    const timer = window.setTimeout(() => { void send({ kind: 'next', node: node.id }).then(ok => { if (!ok) setAuto(false) }) }, 2300)
    return () => window.clearTimeout(timer)
  }, [auto, pending, paused, send, node.id, run.line])
  const line = node.lines[run.line]
  const presentation = game.rules.edition.campaign?.presentation
  const visual = chapterVisual(presentation, run.chapter, node.id)
  const actor = line?.speakerLabel ? undefined : line?.speaker ?? (game.identity ? undefined : visual?.actor)
  const speaker = line?.speakerLabel ?? (line?.speaker && game.rules.people.get(line.speaker)?.name)
  const script = game.rules.scripts.get(run.chapter)
  const place = node.place ?? (script?.start === node.id ? script?.sceneEntry : undefined)
  const opening = script?.heroineOpening
  const openingBeat = node.id === opening?.attack ? 'Lanternwell attack' : node.id === opening?.awakening ? 'Awakening' : undefined
  return <div className="lw-dialogue" aria-label={openingBeat}>
    <div className="lw-scene-visuals">
      <StandardBackdrop presentation={presentation} place={place ?? run.entry.place} plate={visual?.plate}
        consumer={'scene-' + node.id} />
      {actor && <StandardPortrait presentation={presentation} actor={actor}
        outfit={visual?.actor === actor && (visual.outfit || visual.expression) ? visual.outfit : seasonalPortrait(game.play.home.turn.day)}
        expression={visual?.actor === actor ? visual?.expression : undefined} consumer={'scene-' + node.id + '-portrait'} />}
    </div>
    {place && <small>{game.rules.places.get(place)?.name}</small>}
    {speaker && <strong>{speaker}</strong>}
    {line?.cue && <small>{line.cue === 'bloom' ? 'Bloom' : line.cue === 'charm' ? 'Charm' : 'Name'}</small>}
    <p>{game.words(line?.text ?? '')}</p>
    <div className="lw-action-row">
      <button type="button" className="lw-primary" disabled={pending} onClick={() => void send({ kind: 'next', node: node.id })}>Continue</button>
      <button type="button" disabled={pending} onClick={() => void send({ kind: 'skip', node: node.id })}>Skip scene</button>
      <button type="button" aria-pressed={auto} onClick={() => setAuto(!auto)}>Auto</button>
    </div>
  </div>
}

function RoutePlayer({ run, game, index }: { run: ChapterRun; game: GameContextValue; index: CatalogIndex }) {
  const navigate = useNavigate()
  const node = activeNode(game.rules, run)
  const entry = destination(game, run.entry.place, index)
  const returnTo = lanternwellReturnPath(run.entry.returnTo) ?? entry?.href
  const { pending, send } = game
  if (!node) return <p className="lw-note">The saved chapter step is unavailable.</p>
  const upcoming = node.kind === 'camp' ? game.rules.scripts.get(run.chapter)?.nodes.find(step => step.id === node.next) : node
  return <>
    {node.kind === 'scene' && <Scene key={node.id} node={node} run={run} game={game} />}
    {node.kind === 'choice' && <section className="lw-dialogue"><h2>{game.words(node.prompt)}</h2><div className="lw-action-row">
      {node.options.map(option => <button key={option.id} type="button" disabled={pending}
        onClick={() => void send({ kind: 'choose', node: node.id, option: option.id })}>{game.words(option.label)}</button>)}
    </div></section>}
    {!run.battle && (node.kind === 'camp' || node.kind === 'encounter') && upcoming?.kind === 'encounter' &&
      (game.rules.commandVersion >= LANTERNWELL_COMMAND_VERSION ?
        <FrontPrepare key={node.id} node={node} front={upcoming} run={run} game={game} /> :
        <FrontBrief key={node.id} node={node} front={upcoming} run={run} game={game} />)}
    {run.battle && node.kind === 'encounter' && <Hollow key={node.id} node={node} run={run} game={game} />}
    {node.kind === 'ending' && <section className="lw-dialogue">
      <StandardPicture presentation={game.rules.edition.campaign?.presentation}
        asset={chapterVisual(game.rules.edition.campaign?.presentation, run.chapter, node.id)?.plate}
        className="lw-scene-plate" consumer={'scene-' + node.id} />
      <h2>Chapter result</h2>{node.text && <p>{game.words(node.text)}</p>}
      <div className="lw-action-row"><button type="button" className="lw-primary" disabled={pending}
        onClick={() => void send({ kind: 'finish', node: node.id }).then(ok => { if (ok && returnTo) navigate(returnTo) })}>
        {returnTo ? 'Record result and return' : 'Record result'}</button></div></section>}
    <SceneLog game={game} chapter={run.chapter} seen={run.seen} choices={run.choices} />
    {returnTo && <div className="lw-action-row"><Link to={returnTo}>Pause and return</Link></div>}
  </>
}

export function PlayChapter({ chapter, index }: { chapter: LanternwellChapter; index: CatalogIndex }) {
  const game = useLanternwellGame()
  const location = useLocation()
  if (!game) return null
  const { rules, play, send, pending } = game
  const status = chapterAccess(rules, play, chapter)
  if (status === 'Continue' && play.active) return <RoutePlayer run={play.active} game={game} index={index} />
  const script = rules.scripts.get(chapter.id)
  if (status === 'Completed') return <>
    <ChapterJournal receipt={play.journal[chapter.id]!} game={game} />
    {script?.heroineOpening && chapter.team && <div className="lw-action-row">
      <Link to={personHref(script.heroineOpening.actor)}>Her profile</Link>
      <Link to={chapterFilter('team', chapter.team)}>Party chapters</Link>
    </div>}
  </>
  const entry = script && destination(game, script.entry, index)
  const sceneEntry = script?.sceneEntry && script.sceneEntry !== script.entry ? rules.places.get(script.sceneEntry) : undefined
  const heroine = status === 'Meet her first' ? chapter.leads.find(id =>
    !homeIntroductionComplete(play.home, id)) : undefined
  const meeting = heroine && rules.edition.campaign?.homeStories?.find(row => row.actor === heroine)?.first.place
  const meetingPlace = meeting ? destination(game, meeting, index) : undefined
  return <>
    {sceneEntry && <p className="lw-note">Scene opens at {sceneEntry.name}</p>}
    <div className="lw-action-row">
      {status === 'Ready here' && <button type="button" className="lw-primary" disabled={pending}
        onClick={() => void send(rules.commandVersion >= LANTERNWELL_COMMAND_VERSION ?
          { kind: 'open-route', chapter: chapter.id,
            returnTo: lanternwellReturnPath((location.state as { from?: unknown } | null)?.from) ??
              (location.search ? tabHref('chapters') + location.search : undefined) } :
          { kind: 'start', chapter: chapter.id })}>Start chapter</button>}
      {status === 'Travel required' && entry && <button type="button" disabled={pending}
        onClick={() => void send({ kind: 'travel', place: entry.place.id })}>Travel to {entry.place.name}</button>}
      {heroine && <Link to={meetingPlace?.href ?? personHref(heroine)}>
        Meet {rules.people.get(heroine)?.name}{meetingPlace ? ' at ' + meetingPlace.place.name : ''}</Link>}
      {entry && status !== 'Meet her first' && <Link to={entry.href}>Open {entry.place.name}</Link>}
      {status === 'Other chapter active' && play.active && <Link to={chapterHref(play.active.chapter)}>Continue active chapter</Link>}
    </div>
    {status === 'Planned' && <p className="lw-note">This chapter awaits a released script.</p>}
        {status === 'Needs chapters' && <div className="lw-action-row">{chapterPrerequisites(play, chapter).map(id => {
      const prerequisite = index.chapters.get(id)
      return prerequisite && <Link key={id} to={chapterHref(id)}>Required · {chapterTitle(prerequisite, index)}</Link>
    })}</div>}
  </>
}
