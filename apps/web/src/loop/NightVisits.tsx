import { byRelationship } from './relationship-order'
import {
  actionsLeft, crewShiftEnabled, passDayPart, anniversaryOffer, birthdayOffer, birthdaysOf, completeVisit, configuredDuos, duoKey, duoNightSceneId, DUO_NIGHT_SEQUENCES, duoReady, editDuo, formalLooks, greaterLoveOf, isBirthday, longGameEnabled, morningOfMemory,
  NIGHT_VISITS, nightAvailable, nightVisitCount, nightVisits, planVisit, setVisitStay, TRUE_LOVE, useStoryDuos, visitBeats, wantsBirthdayAlone,
  type Birthdays, type Duo, type DuoNightPose, type DuoNightVariant, type FarmSave, type VisitKind, type StoryPack, type Visit,
} from '@farm/domain'
import { useLeave, withParam } from '@luismlorenzana/uma-kit/shell'
import { Button, Sheet } from '@luismlorenzana/uma-kit/ui'
import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLocation } from 'react-router'
import { Avatar } from '../dialogue/Avatar'
import { useIllustrationsState } from '../dialogue/illustrations'
import { seeIllustrationOnce, seeIllustrationsOnce } from './actions'
import { SceneLookProvider } from '../dialogue/Bust'
import { MasterGate } from '../master/MasterGate'
import { currentLoopSave, useLoopSave } from '../save/game'
import { namer } from '../story/people'
import { useStory } from '../story/story'
import { loadRegionalReplayStory } from '../story/regional-delivery'
import { changeHomestead } from './homestead-actions'
import { EveningScene } from './EveningPlayer'
import { LifeScene } from './LifeScene'
import { environment } from '../dialogue/scene-context'
import { Frame } from './ScenePlayer'

type NameOf = (id: string) => string
type BirthdayCheck = (save: FarmSave, id: string) => boolean
type Mode = 'solo' | 'duo' | 'editor'

export default function NightVisits({ replay, morning }: { replay: string | null; morning: boolean }) {
  const save = useLoopSave()
  const pack = useStory()
  const location = useLocation()
  const focus = new URLSearchParams(location.search).get('visits')
  const leave = useLeave()
  const close = async () => {
    const opened = save?.longGame?.morning
    if (morning && save?.today.regionalPass && opened && currentLoopSave()?.longGame?.morning === opened) {
      await changeHomestead(current => current.longGame?.morning === opened
        ? { ...current, longGame: { ...current.longGame, morning: undefined } } : current)
    }
    leave(withParam(location, morning ? 'visitMorning' : replay ? 'visitReplay' : 'visits', null))
  }
  if (!save || !pack || !longGameEnabled(save, pack)) return null
  const [owner, index, beat] = replay?.split(':') ?? []
  const memory = owner && index && /^\d+$/.test(index) ? greaterLoveOf(save, owner).memories[Number(index)] : undefined
  const outing = owner && index && /^e\d+$/.test(index) ? save.longGame?.outings?.[Number(index.slice(1))] : undefined
  const playMorning = morning || beat === 'morning'
  const candidate = morning ? save.longGame?.morning : memory && (playMorning ? morningOfMemory(save, memory) : memory)
  const found = candidate?.who.every(id => !!save.roster[id]) ? candidate : undefined
  return createPortal(<MasterGate skeleton={null}>{master => {
    const birthdays = birthdaysOf(pack, master.birthdays)
    const birthday: BirthdayCheck = (farm, id) => wantsBirthdayAlone(pack, id) && isBirthday(birthdays, id, farm.calendar.day, farm.calendar)
    const nameOf = namer(master, pack)
    if (outing && owner && outing.who.includes(owner)) return <EveningScene save={save} pack={pack} master={master}
      id={outing.who[0]} name={nameOf(outing.who[0])} role="spouse" kind={outing.kind} partner={outing.who[1]} day={outing.day} onDone={close} />
    if (replay || morning) return found
      ? <RecordedVisit save={save} pack={pack} visit={found} morning={playMorning} nameOf={nameOf} onDone={close} onClose={close} />
      : <Sheet open title="Night memories" onClose={close}><p>That scene hasn’t been seen.</p></Sheet>
    return <Visits save={save} pack={pack} birthdays={birthdays} birthday={birthday} focus={focus} nameOf={nameOf} onClose={close} />
  }}</MasterGate>, document.body)
}

function RecordedVisit(props: VisitSceneProps) {
  const { pack, visit, onClose } = props
  const edition = visit.storyEdition !== pack.edition ? visit.storyEdition : undefined
  const [request, retry] = useState(0)
  const [resolved, setResolved] = useState<{ id: string; request: number; story?: StoryPack } | null>(null)
  useEffect(() => {
    if (!edition) return
    let waiting = true
    void loadRegionalReplayStory(edition).then(story => {
      if (waiting) setResolved({ id: edition, request, story })
    }, () => {
      if (waiting) setResolved({ id: edition, request })
    })
    return () => { waiting = false }
  }, [edition, request])
  const loaded = resolved && resolved.id === edition && resolved.request === request ? resolved : null
  if (!edition || loaded?.story) return <VisitScene {...props} pack={loaded?.story ?? pack} />
  return <Sheet open title="Night memory" onClose={onClose}>
    {loaded ? <div className="space-y-2"><p role="status">Connect to load the story from that night.</p>
      <Button onClick={() => retry(at => at + 1)}>Retry</Button></div> : <p role="status">Opening the story from that night…</p>}
  </Sheet>
}

function Visits({ save, pack, birthdays, birthday, focus, nameOf, onClose }: {
  save: FarmSave; pack: StoryPack; birthdays: Birthdays; birthday: BirthdayCheck; focus: string | null; nameOf: NameOf; onClose: () => void
}) {
  const [mode, setMode] = useState<Mode>('solo')
  const [look, chooseLook] = useState<Record<string, number>>({})
  const [active, setActive] = useState<{ visit: Visit; slot: number } | null>(null)
  const [busy, setBusy] = useState(false)
  const inFlight = useRef(false)
  const [error, setError] = useState<string | null>(null)
  const visits = nightVisits(save)
  const beforeNight = crewShiftEnabled(save) && actionsLeft(save) > 0
  const used = nightVisitCount(save)
  const full = used === NIGHT_VISITS
  const available = (id: string) => nightAvailable(save, pack, id)
  const availableDuo = (duo: readonly string[]) => duo.every(id => available(id) && !birthday(save, id))
  const celebrations = (id: string) => {
    const year = anniversaryOffer(save, id)
    return [
      ...(birthdayOffer(save, id, birthdays) ? [{ kind: 'birthday' as const, label: 'Birthday night' }] : []),
      ...(year ? [{ kind: 'anniversary' as const, label: `Anniversary ${year}` }] : []),
    ]
  }
  const compare = byRelationship(save)
  const spouses = Object.keys(save.love).filter(id => save.love[id]?.stage === 'spouse')
    .map(id => ({ id, offers: celebrations(id) }))
    .sort((a, b) => Number(b.id === focus) - Number(a.id === focus) || compare(a.id, b.id))
  const duos = configuredDuos(save, pack).filter(duo => duoReady(save, duo))
  const last = save.longGame?.night?.blockedStay ? undefined : visits.at(-1)
  const stay = save.longGame?.night?.stay && save.homestead.companion === last?.who[0]
  const run = async (rule: (save: FarmSave) => FarmSave, after?: () => void) => {
    if (inFlight.current) return
    inFlight.current = true
    setBusy(true)
    setError(null)
    try { await changeHomestead(rule); after?.() }
    catch (err) { setError(err instanceof Error ? err.message : 'Try again.') }
    finally { setBusy(false); inFlight.current = false }
  }
  const start = (who: Visit['who'], kind: VisitKind) => {
    const visit = planVisit(save, pack, who, kind, id => birthday(save, id), birthdays, kind === 'pajamas' ? undefined : look[who[0]] || undefined)
    if (visit) { setError(null); setActive({ visit, slot: visits.length }) }
  }
  if (active) return <NewVisitScene save={save} pack={pack} visit={active.visit} nameOf={nameOf} busy={busy} error={error}
    onClose={() => setActive(null)}
    onDone={played => void run(s => completeVisit(s, pack, played, active.slot, id => birthday(s, id), birthdays), () => setActive(null))} />
  return <Sheet open onClose={onClose} title={`Night visits · ${used}/${NIGHT_VISITS}`} label="Night visits">
    <div className="space-y-3 pb-2" data-night-visits={visits.length}>
      <div className="flex flex-wrap gap-2" aria-label="Visit type">
        {(['solo', 'duo', 'editor'] as const).filter(value => value !== 'duo' || duos.length > 0).map(value =>
          <Button key={value} variant={mode === value ? 'primary' : 'secondary'} aria-pressed={mode === value} onClick={() => setMode(value)}>
            {{ solo: 'Solo visit', duo: 'Duo visit', editor: 'Duo editor' }[value]}
          </Button>)}
      </div>
      {error && <p role="alert" className="text-danger">{error}</p>}
      {!beforeNight && used === NIGHT_VISITS - 1 && mode !== 'editor' && <p className="text-sm text-ink-soft">
        Choose who to spend your last visit with. You can stay until morning after the visit.
      </p>}
      {!beforeNight && !full && mode !== 'editor' && spouses.some(person => person.offers.length && formalLooks(save, person.id).length > 1) &&
        <details className="rounded-md border border-hairline px-2">
          <summary className="flex min-h-11 items-center font-semibold">Choose look</summary>
          {spouses.filter(person => person.offers.length && formalLooks(save, person.id).length > 1).map(({ id }) =>
            <label key={id} className="flex min-h-11 flex-wrap items-center gap-2">{nameOf(id)}
              <select className="min-h-11 bg-panel" value={look[id] ?? 0} onChange={event => chooseLook({ ...look, [id]: Number(event.target.value) })}>
                <option value={0}>Wardrobe rotation</option>
                {formalLooks(save, id).map(slot => <option key={slot} value={slot}>Formal look {slot}</option>)}
              </select>
            </label>)}
        </details>}
      {mode === 'editor' ? <DuoEditor save={save} pack={pack} nameOf={nameOf} busy={busy} run={run} />
        : beforeNight ? <div className="space-y-2 rounded-md border border-hairline bg-panel p-3">
          <p>Start night to open five spouse visits. This passes the remaining {actionsLeft(save)} daytime {actionsLeft(save) === 1 ? 'action' : 'actions'}.</p>
          <Button disabled={busy} onClick={() => void run(s => passDayPart(s, 'night'))}>Start night</Button>
        </div>
        : full && last ? <div className="space-y-2">
          <p>Fifth visit with {last.who.map(nameOf).join(' and ')}</p>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={onClose}>Say goodnight</Button>
            <Button disabled={busy || !!stay || (last.who.length === 2 ? !availableDuo(last.who) : !available(last.who[0]))} onClick={() => void run(s => setVisitStay(s, pack, last.day, id => birthday(s, id)))}>
              {stay ? 'Staying tonight ✓' : last.who.length === 2 ? 'Spend the night together' : 'Spend the night with ' + nameOf(last.who[0])}
            </Button>
          </div>
        </div> : mode === 'duo' ? <ul className="grid gap-2 sm:grid-cols-2">
          {duos.map(duo => {
            const availableNow = availableDuo(duo)
            return <li key={duoKey(duo)} className="space-y-1">
              <Button variant="secondary" className="w-full" disabled={!availableNow} onClick={() => start(duo[1] === focus ? [duo[1], duo[0]] : duo, 'pajamas')}>{duo.map(nameOf).join(' & ')}</Button>
              {duo.flatMap((id, i) => celebrations(id).map(({ kind, label }) =>
                <Button key={`${id}:${kind}`} variant="secondary" className="w-full" disabled={!availableNow}
                  onClick={() => start([id, duo[1 - i]!], kind)}>{nameOf(id)} · {label}</Button>))}
            </li>
          })}
        </ul> : <ul className="grid gap-2 sm:grid-cols-2">
          {spouses.map(({ id, offers }) => {
            const love = greaterLoveOf(save, id)
            const availableNow = available(id)
            const trip = save.expeditions.find(trip => trip.left <= save.calendar.day && trip.back > save.calendar.day && trip.party.includes(id))
            return <li key={id} className="rounded-md border border-hairline p-2">
              <div className="flex items-center gap-2 pb-2"><Avatar id={id} size={32} label={nameOf(id)} />
                <div><strong>{nameOf(id)}</strong><p className="text-[12px] text-ink-soft">{love.points === TRUE_LOVE ? 'True Love' : `${love.points}/${TRUE_LOVE} Greater Love`}
                  {!availableNow && (trip ? ' · Away on expedition' : birthday(save, id) ? ' · Birthday evening' : ' · Needs a room')}</p></div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" disabled={!availableNow} onClick={() => start([id], 'pajamas')}>Visit</Button>
                {offers.map(({ kind, label }) => <Button key={kind} variant="secondary" disabled={!availableNow}
                  onClick={() => start([id], kind)}>{label}</Button>)}
              </div>
            </li>
          })}
        </ul>}
    </div>
  </Sheet>
}

function DuoEditor({ save, pack, nameOf, busy, run }: { save: FarmSave; pack: StoryPack; nameOf: NameOf; busy: boolean; run: (rule: (save: FarmSave) => FarmSave) => Promise<void> }) {
  const cast = pack.cast.umas.map(uma => uma.characterId)
  const [first, setFirst] = useState(cast[0] ?? '')
  const [second, setSecond] = useState(cast[1] ?? '')
  const [sharing, setSharing] = useState(false)
  const pairs = configuredDuos(save, pack)
  const custom = save.longGame?.duos !== undefined
  const storyCount = configuredDuos(useStoryDuos(save), pack).length
  const linked = pairs.filter(pair => pair.includes(first))
  const options = cast.map(id => <option key={id} value={id}>{nameOf(id)}</option>)
  return <div className="space-y-2">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p data-duo-source={custom ? 'custom' : 'story'}>{custom ? 'Custom duos' : 'Story duos'} · {pairs.length} pairs</p>
      {custom && <Button variant="secondary" disabled={busy} onClick={() => void run(useStoryDuos)}>
        Use story duos ({storyCount})
      </Button>}
    </div>
    <div className="flex flex-wrap items-center gap-2">
      <select className="min-h-11 rounded-md border border-hairline bg-panel px-2" aria-label="First Uma" value={first} onChange={event => setFirst(event.target.value)}>{options}</select>
      <select className="min-h-11 rounded-md border border-hairline bg-panel px-2" aria-label="Second Uma" value={second} onChange={event => setSecond(event.target.value)}>{options}</select>
      <Button disabled={busy || first === second} onClick={() => void run(s => editDuo(s, pack, [first, second], false))}>Add pair</Button>
    </div>
    <p>{nameOf(first)} · {linked.length}/3 partners</p>
    <ul className="space-y-2">
      {linked.map(pair => <li className="flex items-center justify-between gap-2" key={duoKey(pair)}>
        <span>{nameOf(pair.find(id => id !== first)!)} · {duoReady(save, pair) ? 'True Love' : 'Locked'}</span>
        <Button variant="secondary" disabled={busy} onClick={() => void run(s => editDuo(s, pack, pair as Duo, true))}>Remove</Button>
      </li>)}
    </ul>
    <Button variant="secondary" onClick={() => setSharing(!sharing)}>{sharing ? 'Hide story data' : 'Show story data'}</Button>
    {sharing && <textarea readOnly aria-label="household.json duo data" className="w-full rounded-md border border-hairline bg-panel p-2 font-mono text-sm" rows={5}
      value={JSON.stringify({ duos: pairs }, null, 2)} />}
  </div>
}

interface VisitSceneProps {
  save: FarmSave; pack: StoryPack; visit: Visit; morning?: boolean; nameOf: NameOf; busy?: boolean; error?: string | null; onDone: () => void; onClose: () => void
  onStay?: () => void
}
type NewVisitProps = Omit<VisitSceneProps, 'onDone' | 'onStay'> & { onDone: (visit: Visit, stay?: boolean) => void; canStay?: boolean }

function useSharedVisitArt(visit: Visit, enabled: boolean) {
  const [host, partner] = visit.who
  const shared = enabled && partner && visit.kind === 'pajamas'
  const hostArt = useIllustrationsState(shared ? host : null)
  const partnerArt = useIllustrationsState(shared ? partner : null)
  const ready = (pose: DuoNightPose) => {
    if (!partner || !hostArt || !partnerArt || hostArt === 'loading' || partnerArt === 'loading') return false
    const hostScene = hostArt.scenes.find(scene => scene.id === duoNightSceneId(partner, pose))
    const partnerScene = partnerArt.scenes.find(scene => scene.id === duoNightSceneId(host, pose))
    return Boolean(hostScene && partnerScene && hostScene.path === partnerScene.path && hostScene.sha256 === partnerScene.sha256)
  }
  return { ready, loading: hostArt === 'loading' || partnerArt === 'loading' }
}

export function NewVisitScene(props: NewVisitProps) {
  const { visit, onClose } = props
  const { ready, loading } = useSharedVisitArt(visit, true)
  const [expired, setExpired] = useState(false)
  useEffect(() => {
    if (!loading) return
    const timer = setTimeout(() => setExpired(true), 800)
    return () => clearTimeout(timer)
  }, [loading])
  if (loading && !expired) return <Sheet open title="Night visit" onClose={onClose}><p role="status">Loading scene…</p></Sheet>
  const options = (Object.keys(DUO_NIGHT_SEQUENCES) as DuoNightVariant[]).filter(variant => DUO_NIGHT_SEQUENCES[variant].every(ready))
  return <SelectedVisitScene {...props} choices={options} couch={ready('couch')} />
}

function SelectedVisitScene({ choices, couch, onDone, visit, canStay, ...props }: NewVisitProps & { choices: readonly DuoNightVariant[]; couch: boolean }) {
  const [played] = useState<Visit>(() => {
    const duoArt = choices[Math.floor(Math.random() * choices.length)]
    return { ...visit, ...(duoArt ? { duoArt } : {}), ...(couch ? { duoCouch: true } : {}) }
  })
  return <VisitScene {...props} visit={played} onDone={() => onDone(played)} onStay={canStay ? () => onDone(played, true) : undefined} />
}

function VisitScene({ save, pack, visit, morning, nameOf, busy = false, error, onDone, onClose, onStay }: VisitSceneProps) {
  const [part, setPart] = useState(0)
  const beats = useMemo(() => visitBeats(pack, visit, morning), [pack, visit, morning])
  const scene = beats[part]
  const { ready } = useSharedVisitArt(visit, !morning && !!(visit.duoArt || visit.duoCouch))
  const skipPrimary = !!scene?.sharedPose && !ready(scene.sharedPose)
  const duo = visit.who.length === 2
  const alternatives = scene?.artFallbacks
  const optionalArt = useMemo(() => duo ? { alternatives: alternatives ?? [], skipPrimary } : undefined,
    [duo, alternatives, skipPrimary])
  const title = `${morning ? 'Morning' : visit.kind === 'anniversary' ? 'Anniversary ' + visit.anniversary : visit.kind === 'birthday' ? 'Birthday night' : 'Night visit'} · ${visit.who.map(nameOf).join(' & ')}`
  if (!scene) return null
  const final = part === beats.length - 1
  const ending = final ? { label: error ? 'Retry' : morning ? 'Good morning' : 'Goodnight', pending: busy, commit: onDone,
    extra: (onStay || error) ? <div className="space-y-1">
      {error && <p role="alert" className="text-sm">{error}</p>}
      {onStay && <Button disabled={busy} variant="secondary" onClick={onStay}>Stay until morning</Button>}
    </div> : undefined } : undefined
  const room = morning || scene.beat === 'bedside' ? 'bedroom'
    : scene.beat === 'farewell' ? 'home-threshold' : visit.who.length > 1 ? 'sitting-duo' : 'sitting-solo'
  const recordArt = (owner: string, id: string) => {
    const partner = visit.who.find(person => person !== owner)
    const pose = partner && (visit.duoCouch && duoNightSceneId(partner, 'couch') === id ? 'couch'
      : visit.duoArt && DUO_NIGHT_SEQUENCES[visit.duoArt].find(pose => duoNightSceneId(partner, pose) === id))
    if (!partner || !pose) return seeIllustrationOnce(owner, id)
    return ready(pose) ? seeIllustrationsOnce([[owner, id], [partner, duoNightSceneId(owner, pose)]]) : Promise.resolve()
  }
  return <Frame onIllustrationSeen={recordArt} title={title} label={title} scene={`visit:${visit.kind}:${part}`} onSkip={onClose} skipping={busy} closeLabel="Back">
    <SceneLookProvider value={{ day: visit.day + (morning ? 1 : 0), leads: [scene.id], own: scene.outfit, portrait: scene.portrait, resilientPortrait: duo }}>
      <LifeScene key={part} id={scene.id} steps={scene.steps} optionalArt={optionalArt} nameOf={nameOf} farmer={save.farmer.name} atmosphere={environment(save, room, morning ? 'morning' : 'night', visit.day + (morning ? 1 : 0))}
        ending={ending} onDone={final ? onDone : () => setPart(part + 1)} data={{ 'data-visit-beat': scene.beat, 'data-visit-speaker': scene.id }} />
    </SceneLookProvider>
  </Frame>
}
