// The farm's store and its sync engine (copied from uma-rpg at 30a322a): the save lives on the device
// (Dexie) and in a Zustand store; every change writes both and schedules a background sync. Play never waits on the
// network once a device save exists.
//
// Boot expands older calendars and activates the refreshed roster after its story is verified. Neither stamps player progress.
// Earlier saves stop at the start-over card. Its button keeps a dirty device copy before starting fresh
// with the original account. A newer save stops boot and sync and opens the update prompt.
import {
  activateForge, morningShiftDue, prepareDayChange, expandCalendar, freshV6, isOlderSave, newSave, parseSave, parseStored, SAVE_VERSION, touched, versionOf,
  type FarmSave, type OlderSave, type SaveEnvelope, type SaveV9, type StoredSave,
} from '@farm/domain'
import { create } from 'zustand'
import { officialValley } from '../app/valley-profile'
import { conflictEnvelope, saveApi } from '../api/client'
import { forgetArrived } from '../story/news'
import { currentEdition, keepOnCast, prepareRosterSave, prepareStorySave, prepareTownRequests, selectStoryEdition, setRegionalStoryTown, storyReady } from '../story/story'
import type { StagedRegionalStory } from '../story/load'
import { addSafetyCopy, readSafetyCopy, readSaveRow, readStoredRow, removeSafetyCopy, writeRosterUpgrade, writeSaveRow } from './db'
import { reconcile } from './reconcile'

export type GameStatus = 'idle' | 'booting' | 'ready'
export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'offline' | 'error'

export interface GameState {
  uid: string | null
  status: GameStatus
  /** The save active in this session. */
  save: FarmSave | null
  /** The server revision the save is based on (0: never synced). */
  revision: number
  dirty: boolean
  sync: SyncStatus
  lastSyncedAt: string | null
  /** When a newer save last replaced this device's unsynced changes: a safety copy holds them. */
  replacedAt: string | null
}

const INITIAL: GameState = { uid: null, status: 'idle', save: null, revision: 0, dirty: false, sync: 'idle', lastSyncedAt: null, replacedAt: null }

export const useGame = create<GameState>(() => INITIAL)
const isRegionalSave = (save: FarmSave): save is SaveV9 => save.version === 9 && save.region !== undefined && save.castRevision !== undefined
let regionalRuntime: typeof import('./regional-game') | null = null
// Everyone on the farm stays in the story's cast as a save comes in (an Uma a release dropped plays on placeholders).
useGame.subscribe((state, before) => {
  if (state.save !== before.save) {
    const turn = state.save?.region?.turn
    setRegionalStoryTown(turn ? turn.phase === 'night' ? 'town-1' : turn.towns[turn.index] ?? null : null)
    keepOnCast(Object.keys(state.save?.roster ?? {}), state.save?.longGame?.celebrations['cohort:50'] !== undefined)
  }
})

/** The save once booted, or null. */
const views = new WeakMap<FarmSave, FarmSave>()
function gameplaySave(save: FarmSave | null): FarmSave | null {
  if (!save || !isRegionalSave(save) || !save.region.edition || !regionalRuntime) return save
  const cached = views.get(save)
  if (cached) return cached
  const view = regionalRuntime.viewRegionalSave(save, currentEdition()?.forTown)
  views.set(save, view)
  return view
}
export const currentLoopSave = (): FarmSave | null => gameplaySave(useGame.getState().save)
export const useLoopSave = (): FarmSave | null => useGame(s => gameplaySave(s.save))

const validateProfile = (save: StoredSave) => {
  if (officialValley !== (save.version === 9 && save.region?.family === 'official')) {
    throw new Error('This save belongs to another Valley profile.')
  }
}

const editionOf = (save: StoredSave | null | undefined) => save?.version === 9 ? save.region?.edition : undefined
const stageEdition = async (preferred?: string, unchanged?: string) =>
  (await import('../story/load')).stageRegionalStory(preferred, unchanged)

async function exactEdition(save: StoredSave): Promise<StagedRegionalStory | null> {
  const id = editionOf(save)
  if (!id || id === currentEdition()?.id) return null
  const next = await stageEdition(id)
  if (!next) throw new Error('Connect to load this farm’s regional edition.')
  regionalRuntime ??= await import('./regional-game')
  return next
}

async function morningEdition(save: SaveV9) {
  const { index, phase, spent } = save.region.turn
  if (!save.region.edition || index !== 0 || phase !== 'morning' || spent !== 0) return null
  try {
    const next = await stageEdition(undefined, save.region.edition)
    if (!next) return null
    const updated = regionalRuntime!.activateRegionalTier(save, next.edition.roster, next.edition.id)
    return updated === save ? null : { save: updated, story: next }
  } catch {
    // Keep this whole morning on the playable edition. Retry on the next unspent morning.
    return null
  }
}

export async function openCurrentEdition(): Promise<boolean> {
  const edition = currentEdition(), save = useGame.getState().save
  if (!edition || !save) return false
  regionalRuntime ??= await import('./regional-game')
  if (!isRegionalSave(save) && !regionalRuntime.canOpenRegion(save)) return false
  const ready = regionalRuntime.activateRegionalTier(save, edition.roster, edition.id)
  if (ready !== save) await commit(ready)
  else if (ready.region.edition && !loadingShift) {
    loadingShift = true
    try {
      const upgrade = await morningEdition(ready)
      if (upgrade && useGame.getState().save === save) await publishRegional(upgrade.save, upgrade.story)
    } finally {
      loadingShift = false
    }
  }
  return ready.region.edition === edition.id
}

/** A save from a newer app: this build can't play it, and nothing writes over it (the kit's update prompt brings the
 * build that can). */
export const NEWER_SAVE_WORDS = 'This save is from a newer version of the farm.'

/** A stored save as the farm plays it. The
 * same object comes back when nothing changed, so the store knows when to commit. */
function playable(save: StoredSave): FarmSave {
  if (versionOf(save) > SAVE_VERSION) throw new Error(NEWER_SAVE_WORDS)
  return prepareRosterSave(isOlderSave(save) ? freshV6(save) : save.version === 5 ? expandCalendar(save) : save)
}

/** A server envelope as the farm plays it, and whether its save changed on the way (an older save made new). */
function playableEnvelope(envelope: SaveEnvelope): { revision: number; save: FarmSave | null; migrated: boolean; original?: StoredSave } {
  if (!envelope.save) return { revision: envelope.revision, save: null, migrated: false }
  validateProfile(envelope.save)
  const save = playable(envelope.save)
  const edition = editionOf(save)
  const prepared = !edition || edition === currentEdition()?.id ? prepareStorySave(save) : save
  return { revision: envelope.revision, save: prepared, migrated: save !== envelope.save, original: envelope.save }
}

/** A new account: day 1, nobody on the roster yet; the farmer's name is the first tap. */
const freshSave = (uid: string): FarmSave => prepareRosterSave(newSave(uid, nowIso()))

const nowIso = () => new Date().toISOString()

function persist(): Promise<void> {
  const { uid, save, revision, dirty, lastSyncedAt } = useGame.getState()
  if (!uid || !save) return Promise.resolve()
  return writeSaveRow({ id: 'main', uid, revision, save, dirty, lastSyncedAt })
}

/** An older save boot found, waiting for the start-over card's button: where it was, its revision, and whether the
 * device held changes the server never got. */
interface OlderFound {
  save: OlderSave
  revision: number
  dirty: boolean
  lastSyncedAt: string | null
  fromDevice: boolean
}
let olderFound: OlderFound | null = null

/** Whether boot stopped at an older save: the start-over card shows until `startOver`. */
export const startingOver = (): boolean => olderFound !== null

/**
 * Opens the device save, else the server's, else starts a new account. Safe to call again for the same uid. A fresh
 * device needs the server's answer first: starting a new save offline could later outrank the real one (the conflict rule
 * keeps the save changed last), so boot fails instead and the gate offers Retry. Resolves whether the farm starts over:
 * a save older than v5 waits for the start-over card's button (`startOver`).
 */
export async function boot(uid: string): Promise<{ startOver: boolean }> {
  const state = useGame.getState()
  if (state.uid === uid && state.status !== 'idle') return { startOver: startingOver() }
  useGame.setState({ ...INITIAL, uid, status: 'booting' })
  olderFound = null
  try {
    const row = await readSaveRow(uid)
    const remote = row ? null : await saveApi.load()
    const stored = row?.save ?? remote?.save
    if (stored && versionOf(stored) > SAVE_VERSION) throw new Error(NEWER_SAVE_WORDS)
    if (stored) validateProfile(stored)
    await storyReady(editionOf(stored))
    if (editionOf(stored) && currentEdition()?.id !== editionOf(stored)) throw new Error('Connect to load this farm’s regional edition.')
    if (currentEdition()) regionalRuntime ??= await import('./regional-game')
    if (row) {
      if (isOlderSave(row.save)) {
        olderFound = { save: row.save, revision: row.revision, dirty: row.dirty, lastSyncedAt: row.lastSyncedAt ?? null, fromDevice: true }
        return { startOver: true }
      }
      const save = playable(row.save)
      const prepared = prepareStorySave(save)
      const rosterUpgrade = save.version === 7 && row.save.version !== 7
      if (rosterUpgrade) await writeRosterUpgrade({ ...row, save: prepared, dirty: true }, row.save, true)
      useGame.setState({ status: 'ready', save: prepared, revision: row.revision, dirty: row.dirty || save !== row.save, lastSyncedAt: row.lastSyncedAt ?? null })
      if (save !== row.save && !rosterUpgrade) await persist()
      await openCurrentEdition()
      void syncNow()
      return { startOver: false }
    }
    if (!remote) throw new Error('The cloud save could not be read.')
    if (remote.save && isOlderSave(remote.save)) {
      olderFound = { save: remote.save, revision: remote.revision, dirty: false, lastSyncedAt: null, fromDevice: false }
      return { startOver: true }
    }
    if (remote.save) {
      const save = playable(remote.save)
      const migrated = save !== remote.save
      const prepared = prepareStorySave(save)
      const lastSyncedAt = nowIso()
      const rosterUpgrade = save.version === 7 && remote.save.version !== 7
      if (rosterUpgrade) await writeRosterUpgrade({ id: 'main', uid, revision: remote.revision, save: prepared, dirty: true, lastSyncedAt }, remote.save)
      useGame.setState({ status: 'ready', save: prepared, revision: remote.revision, dirty: migrated, sync: migrated ? 'idle' : 'synced', lastSyncedAt })
      if (!rosterUpgrade) await persist()
      await openCurrentEdition()
      if (migrated) void syncNow()
      return { startOver: false }
    }
    useGame.setState({ status: 'ready', revision: remote.revision })
    // A new farm meets the story in its opening: no "New story arrived" the first morning.
    forgetArrived()
    const fresh = freshSave(uid)
    if (officialValley) {
      const edition = currentEdition()
      if (!edition || !regionalRuntime) throw new Error('The new Valley edition is unavailable.')
      const opened = regionalRuntime.activateRegionalTier(fresh, edition.roster, edition.id)
      await commit({ ...opened, region: { ...opened.region, family: 'official' } })
    } else {
      await commit(fresh)
      await openCurrentEdition()
    }
    return { startOver: false }
  } catch (err) {
    olderFound = null
    useGame.setState({ ...INITIAL })
    throw err
  }
}

/**
 * The start-over card's button: the older save boot found becomes a fresh v6 on day 1, its account copied whole, and
 * is committed unstamped, so it uploads (the server backs the older save up when the v6 replaces it). A device save with
 * changes the server never got is kept first as a safety copy; if it can't be kept, nothing changes and this throws.
 */
export async function startOver(): Promise<void> {
  const found = olderFound
  const { uid } = useGame.getState()
  if (!found || !uid) return
  if (found.fromDevice && found.dirty) {
    const kept = await addSafetyCopy({ uid, reason: 'wiped', at: nowIso(), revision: found.revision, save: (await readStoredRow(uid)) ?? found.save })
    if (!kept) throw new Error('This device couldn’t keep a copy of its save. Try again.')
  }
  olderFound = null
  useGame.setState({ status: 'ready', revision: found.revision, dirty: found.dirty, lastSyncedAt: found.lastSyncedAt })
  forgetArrived()
  await commit(prepareRosterSave(freshV6(found.save)))
}

export function resetGame(): void {
  olderFound = null
  useGame.setState(INITIAL)
}

/** Every change goes through here: on screen, on the device, then to the server. It never stamps `updatedAt`: a player's
 * change arrives stamped by its rule. */
let loadingShift = false

async function publishRegional(save: FarmSave, story: StagedRegionalStory | null): Promise<void> {
  const notify = story ? selectStoryEdition(story) : undefined
  useGame.setState({ save, dirty: true })
  notify?.()
  await persist()
  scheduleSync()
}

export async function commit(save: FarmSave): Promise<void> {
  const before = useGame.getState().save
  if (before && isRegionalSave(before) && before.region.edition && save.version !== 9 && save.today.regionalPass) {
    if (!regionalRuntime) throw new Error('The regional game is still loading.')
    save = regionalRuntime.applyRegionalView(before, save, currentLoopSave())
  }
  validateProfile(save)
  if (before && save.version < before.version) throw new Error(NEWER_SAVE_WORDS)
  if (loadingShift) throw new Error('The morning shift is still loading. Try again in a moment.')
  if (save.version === 9) {
    save = parseSave(save)
    if (before && before.version < 9) {
      const { uid, revision, lastSyncedAt } = useGame.getState()
      if (!uid || uid !== save.account.uid) throw new Error('Open the farm account before moving to the region.')
      const original = await readSaveRow(uid)
      if (!original || original.revision !== revision || useGame.getState().save !== before) {
        throw new Error('The farm changed before the region could be opened. Try again.')
      }
      await writeRosterUpgrade({ id: 'main', uid, revision, save, dirty: true, lastSyncedAt },
        original.save, true, () => useGame.getState().save === before)
    }
    const id = editionOf(save)
    if (id && (id !== currentEdition()?.id || before?.calendar.day !== save.calendar.day)) {
      loadingShift = true
      try {
        const exact = await exactEdition(save)
        const upgrade = exact || !isRegionalSave(save) ? null : await morningEdition(save)
        if (useGame.getState().save !== before) throw new Error('The farm changed while the morning was loading. Try again.')
        await publishRegional(upgrade?.save ?? save, exact ?? upgrade?.story ?? null)
      } finally {
        loadingShift = false
      }
    } else {
      await publishRegional(save, null)
    }
    return
  }
  if (!save.forge) save = { ...save, forge: activateForge(before ?? save).forge }
  if (before) save = prepareDayChange(before, save)
  if (morningShiftDue(save)) {
    loadingShift = true
    try {
      const { finishMorningShift } = await import('../loop/morning-shift')
      save = await finishMorningShift(save)
      if (useGame.getState().save !== before) throw new Error('The farm changed while the shift was loading. Try again.')
    } finally {
      loadingShift = false
    }
  }
  save = prepareTownRequests(save)
  useGame.setState({ save, dirty: true })
  await persist()
  scheduleSync()
}

// --- Sync -------------------------------------------------------------------------------------------------------

let timer: ReturnType<typeof setTimeout> | null = null
let running: Promise<void> | null = null
let again = false

function scheduleSync(delayMs = 1500): void {
  if (timer) clearTimeout(timer)
  timer = setTimeout(() => {
    timer = null
    void syncNow()
  }, delayMs)
}

/** One sync pass: read the server, then adopt, push, or do nothing (reconcile.ts). Concurrent calls coalesce. */
export function syncNow(): Promise<void> {
  if (running) {
    again = true
    return running
  }
  running = (async () => {
    do {
      again = false
      await syncPass()
    } while (again)
  })().finally(() => {
    running = null
  })
  return running
}

async function syncPass(): Promise<void> {
  const start = useGame.getState()
  if (!start.uid || !start.save) return
  if (loadingShift) { scheduleSync(); return }
  useGame.setState({ sync: 'syncing' })
  try {
    let remote = playableEnvelope(await saveApi.load())
    for (let attempt = 0; attempt < 3; attempt++) {
      const local = useGame.getState()
      if (loadingShift) { scheduleSync(); return }
      const step = reconcile(local, remote)
      if (step.kind === 'none') break
      if (step.kind === 'hold') throw new Error('The device has unsynced changes from before the save upgrade.')
      if (step.kind === 'adopt') {
        const story = await exactEdition(step.envelope.save)
        if (loadingShift) { scheduleSync(); return }
        if (useGame.getState().save !== local.save) {
          again = true // changed meanwhile: decide again next pass
          break
        }
        // Unsynced changes are never replaced without a copy: no copy, no adopt, and the warning shows instead.
        if (step.replacesUnsynced && local.save) {
          const kept = await addSafetyCopy({ uid: start.uid, reason: 'replaced', at: nowIso(), revision: local.revision, save: local.save })
          if (!kept) throw new Error('no safety copy')
          if (useGame.getState().save !== local.save) {
            again = true
            break
          }
        }
        if (remote.original && remote.original.version !== 7 && step.envelope.save.version === 7) {
          await writeRosterUpgrade({ id: 'main', uid: start.uid, revision: step.envelope.revision, save: step.envelope.save,
            dirty: true, lastSyncedAt: local.lastSyncedAt }, remote.original, false, () => useGame.getState().save === local.save)
          if (useGame.getState().save !== local.save) {
            again = true
            break
          }
        }
        // An older save made new isn't what the server holds: it goes up on the next pass.
        if (loadingShift) { scheduleSync(); return }
        const notify = story ? selectStoryEdition(story) : undefined
        useGame.setState({ save: story ? prepareStorySave(step.envelope.save) : step.envelope.save, revision: step.envelope.revision, dirty: remote.migrated,
          ...(step.replacesUnsynced ? { replacedAt: nowIso() } : {}) })
        notify?.()
        await persist()
        if (remote.migrated) again = true
        break
      }
      try {
        const stored = await saveApi.put(step.baseRevision, step.save)
        const changedSince = useGame.getState().save !== step.save
        useGame.setState({ revision: stored.revision, dirty: changedSince })
        await persist()
        if (changedSince) again = true
        break
      } catch (err) {
        const current = conflictEnvelope(err)
        if (!current) throw err
        remote = playableEnvelope(current) // someone else wrote first: reconcile against what's stored now
      }
    }
    // Changes left unsent (three conflicts in a row) aren't synced; the time says when the server last held everything.
    const { dirty } = useGame.getState()
    if (dirty && !again) throw new Error('changes left unsent')
    useGame.setState({ sync: 'synced', ...(dirty ? {} : { lastSyncedAt: nowIso() }) })
    if (!dirty) await persist()
  } catch {
    useGame.setState({ sync: typeof navigator !== 'undefined' && navigator.onLine === false ? 'offline' : 'error' })
  }
}

/**
 * Puts a safety copy back, the player's own choice, so it counts as the newest change and uploads over the server's.
 * What it replaces becomes a safety copy first, so a restore can be undone. False, changing nothing, when the copy can't
 * be read or today's save can't be kept.
 */
export async function restoreSafetyCopy(id: number): Promise<boolean> {
  const { uid, save, revision } = useGame.getState()
  if (!uid || !save) return false
  const copy = await readSafetyCopy(id)
  if (copy?.uid !== uid) return false
  let restored: FarmSave
  try {
    const stored = parseStored(copy.save)
    validateProfile(stored)
    // A copy from before v5 would only start over again: it isn't restored.
    if (isOlderSave(stored) || (save.version >= 8 && stored.version < save.version)) return false
    const { start, expandedAt } = save.calendar
    if (stored.calendar.day < Math.max(start ?? 1, expandedAt ?? 1)) return false
    // The clock setting belongs to this cloud farm, including when restoring its unsynced progress.
    const recovered = playable(stored)
    restored = { ...recovered, calendar: { ...save.calendar, day: recovered.calendar.day } }
  } catch {
    return false
  }
  if (!(await addSafetyCopy({ uid, reason: 'restore', at: nowIso(), revision, save }))) return false
  try {
    await commit(touched(activateForge(restored), nowIso()))
  } catch {
    return false
  }
  if (copy.reason !== 'roster-upgrade') await removeSafetyCopy(id)
  useGame.setState({ replacedAt: null })
  return true
}

/** The warning that a newer save replaced this device's changes has been read. */
export function seeReplaced(): void {
  useGame.setState({ replacedAt: null })
}

/** Syncs when the app comes back to the foreground or the network returns. Returns a stop function. (No push schedule:
 * days are turns, so nothing finishes while the app is closed.) */
export function startSyncTriggers(): () => void {
  const onVisible = () => {
    if (document.visibilityState === 'visible') void syncNow()
  }
  const onOnline = () => void syncNow()
  document.addEventListener('visibilitychange', onVisible)
  window.addEventListener('online', onOnline)
  return () => {
    document.removeEventListener('visibilitychange', onVisible)
    window.removeEventListener('online', onOnline)
  }
}
