// The loop's global sheets: `?sheet=end`, End the day;
// `?sheet=calendar`, the calendar screen from the bar's date (`CalendarScreen.tsx`, on demand); `?sheet=bin`, the shipping bin from the map or the gold
// chip; `?sheet=shop`, the shop; `?sheet=rank`, the Farm Rank from its chip. Each opens over the page it was tapped on,
// so Back closes it. Loaded on demand when one opens. End the day opens **Tonight** while an evening slot is free and
// someone can spend it (or anyone is married: the night's companion), and the night is a fade to dusk and back up on the
// morning (`night-fade.ts`), where the night's companion greets you (`?life=morning:<id>`).
import {
  daySetState, ENTRY_POINTS, FARM_RANK_POINTS, farmPointsOf, FESTIVAL_PLACE_POINTS, farmRankOf, farmRankOpens, GOLD_PER_POINT, MILESTONE_POINTS, nextFarmRank, REGION_BUDGETS, regionalActionsLeft, regionalPhaseKey, tonightOpens, type RegionalDaytimeDestination,
} from '@farm/domain'
import { useLeave, withParam } from '@luismlorenzana/uma-kit/shell'
import { Button, Sheet, useReducedMotionSetting } from '@luismlorenzana/uma-kit/ui'
import { GuideButton } from '../guide/Guide'
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { currentLoopSave, useGame, useLoopSave } from '../save/game'
import { useStory } from '../story/story'
import { advanceRegionalPhase, endTheDay, skipValleyDaytime } from './actions'
import { BinSheet, ShopSheet } from './GoodsSheets'
import { useAskBeforeEnd } from './ask'
import { withNightFade } from './night-fade'
import { nudgeWords } from './words'
import { afterRegionalAfternoon, regionalHref, regionalStepLabel, useFarmScope, useValley } from '../world/town-scope'
import { FarmContext } from '../world/FarmContext'

const Tonight = lazy(() => import('./Tonight'))
const CalendarScreen = lazy(() => import('./CalendarScreen'))
const ValleyDates = lazy(() => import('./ValleyDates'))
const ValleyPersonalEnding = lazy(() => import('./ValleyPersonalEnding'))
const WhatNext = lazy(() => import('./WhatNext'))

export default function LoopSheets({ sheet }: { sheet: 'end' | 'fast-advance' | 'calendar' | 'dates' | 'personal-ending' | 'bin' | 'shop' | 'rank' | 'next' }) {
  const close = useClose()
  switch (sheet) {
    case 'end': return <EndDay />
    case 'fast-advance': return <FastAdvance onClose={close} />
    case 'personal-ending': return <Suspense fallback={null}><ValleyPersonalEnding onClose={close} /></Suspense>
    case 'dates': return <Suspense fallback={null}><ValleyDates onClose={close} /></Suspense>
    case 'calendar': return <Suspense fallback={null}><CalendarScreen onClose={close} /></Suspense>
    case 'bin': return <BinSheet onClose={close} />
    case 'shop': return <ShopSheet onClose={close} />
    case 'rank': return <RankSheet />
    case 'next': return <Suspense fallback={null}><WhatNext onClose={close} /></Suspense>
  }
}

function useClose(): () => void {
  const location = useLocation()
  const leave = useLeave()
  return () => {
    const params = new URLSearchParams(location.search)
    params.delete('sheet')
    params.delete('weddingPlan')
    params.delete('calendarDay')
    params.delete('calendarUma')
    params.delete('calendarTown')
    params.delete('datePartner')
    params.delete('endingActor')
    const rest = params.toString()
    leave(`${location.pathname}${rest ? `?${rest}` : ''}`)
  }
}

/**
 * End the day: the tab opens `?sheet=end`. When all is set, or the Menu's switch skips the question, the
 * day ends at once; otherwise one line says what's left, with End anyway and Back. Either way the morning opens on the
 * farm. The day the tap meant is held, so a second tap or a save that moved on meanwhile ends nothing more. Tonight
 * opens first while an evening is free and someone can spend it, decided
 * once as the sheet opens (so a played evening doesn't end the day by itself), and the night fades through dusk.
 */
function EndDay() {
  const valley = useValley()
  return valley ? <EndRegionalPass valley={valley} /> : <EndSingleTownDay />
}

function FastAdvance({ onClose }: { onClose: () => void }) {
  const valley = useValley()
  const navigate = useNavigate()
  const returnTo = withParam(useLocation(), 'sheet', null)
  const running = useRef(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  if (!valley || valley.region.turn.phase === 'night') return null
  const { turn } = valley.region
  const laterTowns = turn.towns.slice(turn.index + 1)
  async function go(destination: RegionalDaytimeDestination | 'next') {
    if (running.current) return
    running.current = true
    setPending(true)
    setError(null)
    try {
      const phase = regionalPhaseKey(turn)
      if (destination === 'next') {
        const advanced = await advanceRegionalPhase(phase)
        navigate(advanced && turn.phase === 'afternoon' ? afterRegionalAfternoon(turn) : returnTo, { replace: true })
      } else {
        await skipValleyDaytime(phase, destination)
        navigate(destination === 'night' ? '/valley?view=estate' : regionalHref('town', destination), { replace: true })
      }
    } catch (err) {
      running.current = false
      setPending(false)
      setError(err instanceof Error ? err.message : 'The farm couldn’t advance. Try again.')
    }
  }
  return <Sheet open title="Fast advance" label="Fast advance" onClose={onClose}>
    <div className="space-y-3">
      <p className="font-semibold" data-advance-current>{valley.names.find(row => row.id === valley.current)?.name} · {turn.phase === 'morning' ? 'Morning' : 'Afternoon'}</p>
      <p className="text-[14px] text-ink-soft">Each skipped farm runs its morning crew shift. Unused actions in skipped phases expire.</p>
      <div className="flex flex-wrap gap-2">
        {(turn.phase === 'morning' || laterTowns.length > 0) && <Button className="flex-1" variant="secondary"
          onClick={() => void go('next')} disabled={pending} data-advance-next>{regionalStepLabel(turn)}</Button>}
        <Button className="flex-1" onClick={() => void go('night')} disabled={pending} data-advance-to="night">Go to shared night</Button>
      </div>
      {laterTowns.length > 0 && <section aria-label="Continue in a later town" className="space-y-1">
        <h3 className="text-micro">Continue in a later town</h3>
        <div className="grid grid-cols-2 gap-2">
          {laterTowns.map(id => <Button key={id} variant="secondary" onClick={() => void go(id)} disabled={pending} data-advance-to={id}>
            {valley.names.find(town => town.id === id)?.name ?? id}
          </Button>)}
        </div>
      </section>}
      {error && <p role="alert" className="text-[13px] text-danger">{error}</p>}
    </div>
  </Sheet>
}

function EndRegionalPass({ valley }: { valley: NonNullable<ReturnType<typeof useValley>> }) {
  const { turn } = valley.region
  const title = regionalStepLabel(turn)
  const remaining = regionalActionsLeft(turn)
  const phase = useRef(regionalPhaseKey(turn)).current
  const emptyEstate = turn.phase === 'night' && Object.keys(valley.region.estate.residents).length === 0
  const confirm = useAskBeforeEnd() && remaining > 0 && !emptyEstate && regionalPhaseKey(turn) === phase
  const navigate = useNavigate()
  const returnTo = withParam(useLocation(), 'sheet', null)
  const close = useClose()
  const advancing = useRef(false)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const advance = useCallback(async () => {
    if (advancing.current) return
    const current = useGame.getState().save?.region?.turn
    if (!current || regionalPhaseKey(current) !== phase) return navigate('/valley', { replace: true })
    advancing.current = true
    setError(null)
    setPending(true)
    try {
      if (!await advanceRegionalPhase(phase)) return navigate(returnTo, { replace: true })
      const next = current.phase === 'night' && currentLoopSave()?.longGame?.morning ? '/valley?visitMorning=1'
        : current.phase === 'afternoon' ? afterRegionalAfternoon(current) : current.phase === 'morning' ? returnTo : regionalHref('farm')
      navigate(next, { replace: true })
    } catch (err) {
      advancing.current = false
      setPending(false)
      setError(err instanceof Error ? err.message : 'That didn’t work. Try again.')
    }
  }, [navigate, phase, returnTo])
  useEffect(() => { if (!confirm) void advance() }, [confirm, advance])
  if (!confirm && !error) return null
  const town = valley.names.find(name => name.id === valley.current)
  const unit = turn.phase === 'night' ? 'night visits' : 'actions'
  const description = turn.phase === 'morning' ? `Run the morning crew shift at ${town?.farm} and start ${town?.name}’s afternoon with ${REGION_BUDGETS[turn.budget].afternoon} actions.`
    : turn.phase === 'night' ? 'Finish the shared night and advance the date.' : `${town?.name}’s daytime pass closes.`
  return <Sheet open onClose={close} label={title} title={title} footer={<div className="grid grid-cols-2 gap-2">
    <Button variant="secondary" onClick={close}>Back</Button>
    <Button onClick={() => void advance()} disabled={pending} data-action="end-anyway">{error ? 'Try again' : title}</Button>
  </div>}>
    <p data-end-line>{description}</p><p className="text-[13px] text-ink-soft">Unused {unit} · {remaining}</p>
    {error && <p role="alert" className="text-[13px] text-danger">{error}</p>}
  </Sheet>
}

function EndSingleTownDay() {
  const save = useLoopSave()
  const ask = useAskBeforeEnd()
  const navigate = useNavigate()
  const close = useClose()
  const reduced = useReducedMotionSetting()
  const pack = useStory()
  const day = useRef(save?.calendar.day ?? null)
  const started = useRef(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const set = useMemo(() => (save ? daySetState(save) : null), [save])
  // Tonight or the sheet, decided once the pack is in (the night waits for it anyway).
  const [tonight, setTonight] = useState<boolean | null>(null)
  useEffect(() => {
    if (tonight === null && save && pack) setTonight(!save.today.regionalPass && tonightOpens(save, pack))
  }, [tonight, save, pack])
  const end = useCallback(async () => {
    if (started.current || day.current === null) return
    started.current = true
    setPending(true)
    setError(null)
    const night = async () => {
      await endTheDay(day.current!)
      // The night's companion greets you as the morning comes up, over the morning's card.
      const morning = currentLoopSave()
      const greets = morning?.summary?.hearts.find((h) => h.kind === 'morning')
      navigate(morning?.longGame?.morning ? '/?visitMorning=1' : greets ? `/?life=morning:${greets.id}` : '/', { replace: true })
    }
    try {
      await withNightFade(night, reduced)
    } catch (err) {
      started.current = false
      setPending(false)
      setError(err instanceof Error ? err.message : 'That didn’t work. Try again.')
    }
  }, [navigate, reduced])
  const atOnce = set !== null && tonight === false && (set.allSet || !ask)
  useEffect(() => {
    if (atOnce) void end()
  }, [atOnce, end])
  if (!save || !set || tonight === null || (atOnce && error === null)) return null
  if (tonight && pack) {
    return <Suspense fallback={null}><Tonight save={save} pack={pack} pending={pending} error={error} onEnd={() => void end()} onBack={close} /></Suspense>
  }
  return (
    <Sheet
      open
      onClose={close}
      label="End the day"
      footer={
        <div className="grid grid-cols-2 gap-2">
          <Button variant="secondary" onClick={close} >Back</Button>
          <Button onClick={() => void end()} disabled={pending} data-action="end-anyway">{error ? 'Try again' : set.allSet ? 'End the day' : 'End anyway'}</Button>
        </div>
      }
    >
      <p className="py-1 font-display text-[18px] font-semibold" data-end-line>{set.allSet ? 'Out of actions' : nudgeWords(set)}</p>
      {set.allSet && <p className="text-[13px] text-ink-soft">Building, town visits and shopping are free.</p>}
      {error && <p className="text-[13px] text-danger">{error}</p>}
    </Sheet>
  )
}

/** The Farm Rank: the rank and its points, the way to the next with what it opens, and where the
 * points come from on this farm. Points are counted each night. */
function RankSheet() {
  const current = useLoopSave()
  const scope = useFarmScope('town-1')
  const save = scope.active ? current : scope.farm
  const close = useClose()
  if (!save) return null
  const rank = farmRankOf(save.farm.points)
  const next = nextFarmRank(save.farm.points)
  const from = FARM_RANK_POINTS[rank - 1]!
  const share = next ? Math.min(1, (save.farm.points - from) / (next.points - from)) : 1
  const parts = farmPointsOf(save)
  const rows: [string, string, number][] = [
    ['Shipping', `1 per ${GOLD_PER_POINT}g`, parts.shipped],
    ['Diary entries', `${ENTRY_POINTS} each`, parts.entries],
    ['Milestones', `${MILESTONE_POINTS} each`, parts.milestones],
    ['Festivals', `${FESTIVAL_PLACE_POINTS[1]} · ${FESTIVAL_PLACE_POINTS[2]} · ${FESTIVAL_PLACE_POINTS[3]} a place`, parts.festivals],
  ]
  return (
    <Sheet open onClose={close} title={`Farm Rank ${rank}${scope.name ? ` · ${scope.name.farm}` : ''}`} label="Farm Rank">
      <div className="space-y-4 pb-2" data-rank-sheet={rank}>
        <FarmContext changeTown />
        <div>
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-display text-[20px] font-bold" data-points>{save.farm.points.toLocaleString('en-US')} points</p>
            <GuideButton topic="rank" title="The Farm Rank" label="About the Farm Rank">
              <p>The farm’s own rank, from what you earn and grow. Points come from shipping, the Diary (each good shipped once, and milestones) and the festivals’ places: 150 for 1st, 75 for 2nd, 25 for 3rd. Decorations add more later.</p>
              <p>Points are counted each night. A new rank offers places to build, with gold and the farm’s goods, and more land, beds and seeds.</p>
            </GuideButton>
          </div>
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-sunken" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(share * 100)}
            aria-label={next ? `To Farm Rank ${next.rank}` : 'Top rank'}>
            <div className="h-full rounded-full bg-accent" style={{ width: `${share * 100}%` }} />
          </div>
          <p className="pt-1 text-[13px] text-ink-soft" data-next>
            {next ? `${(next.points - save.farm.points).toLocaleString('en-US')} more for Farm Rank ${next.rank} (${next.points.toLocaleString('en-US')})` : 'The top rank'}
          </p>
        </div>
        {next && (
          <section aria-label={`Farm Rank ${next.rank} opens`}>
            <h3 className="text-micro pb-1">Farm Rank {next.rank} opens</h3>
            <ul className="divide-y divide-hairline rounded-md border border-hairline" data-opens>
              {farmRankOpens(next.rank).map((what) => <li key={what} className="flex min-h-11 items-center px-3 text-[15px]">{what}</li>)}
            </ul>
          </section>
        )}
        <section aria-label="Points so far">
          <h3 className="text-micro pb-1">Points so far</h3>
          <ul className="divide-y divide-hairline rounded-md border border-hairline">
            {rows.map(([what, rule, points]) => (
              <li key={what} className="flex min-h-11 items-center gap-2 px-3 text-[15px]" data-source={what}>
                <span className="flex-1">{what} <span className="text-[12px] text-ink-faint">· {rule}</span></span>
                <span className="font-semibold">{points.toLocaleString('en-US')}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </Sheet>
  )
}
