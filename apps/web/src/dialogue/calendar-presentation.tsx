import { calendarArtArchive, calendarSplash, parseCalendarArt, type CalendarArt, type CalendarImage, type CalendarPortraitRequest, type CalendarSplashRequest } from '@farm/domain'
import { createDialoguePortraitResolver, FullFramePortrait as SharedPortrait,
  type DialogueFrame, type DialoguePortraitOutfit } from '@luismlorenzana/uma-stage/dialogue'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { readCalendarPack } from '../content/client'

const selections = new Map<string | undefined, { until: number; result: Promise<CalendarArt | undefined> }>()
export function readCalendarArt(revision?: string) {
  if (revision === 'base') return Promise.resolve(undefined)
  const now = Date.now()
  for (const [pin, row] of selections) if (row.until <= now) selections.delete(pin)
  let selected = selections.get(revision)
  if (!selected) {
    const path = 'calendar-art/' + (revision ? calendarArtArchive(revision) : 'active.json')
    const result = readCalendarPack(path).then(bytes => {
      const art = parseCalendarArt(JSON.parse(new TextDecoder().decode(bytes)))
      return !revision || revision === art.revision ? art : undefined
    }).catch(() => undefined)
    selected = { until: now + 30_000, result }
    selections.set(revision, selected)
  }
  return selected.result
}
export function useCalendarArt(pinned?: string, revision?: string) {
  const [value, setValue] = useState<{ pin: string; art?: CalendarArt }>()
  const key = pinned && pinned + '/' + (revision ?? 'latest')
  useEffect(() => {
    if (!key) return
    let active = true
    void readCalendarArt(revision).then(art => { if (active) setValue({ pin: key, art }) })
    return () => { active = false }
  }, [key, revision])
  return value?.pin === key ? value?.art : undefined
}

export function readCalendarImage(file: CalendarImage, revision: string) {
  const path = 'calendar-art/' + revision + '/' + file.path
  return readCalendarPack(path, { ...file, path })
}

export function useFullFrame(files: readonly CalendarImage[], identity: string, revision?: string) {
  const key = files.map(file => file.sha256).join('/')
  const [picture, setPicture] = useState<{ identity: string; key: string; url: string; file: CalendarImage }>()
  useEffect(() => {
    if (!key || !revision) return
    let live = true
    let held: string | undefined
    void (async () => {
      for (const file of files) {
        let url: string | undefined
        try {
          const bytes = await readCalendarImage(file, revision)
          if (!live) return
          url = URL.createObjectURL(new Blob([Uint8Array.from(bytes)], { type: 'image/webp' }))
          const decoded = new Image()
          decoded.src = url
          await decoded.decode()
          if (!live) return
          if (decoded.naturalWidth !== file.width || decoded.naturalHeight !== file.height) continue
          held = url
          setPicture({ key, identity, url, file })
          return
        } catch { /* Try the exact same actor's next approved fallback. */ }
        finally { if (url && url !== held) URL.revokeObjectURL(url) }
      }
    })()
    return () => { live = false; if (held) URL.revokeObjectURL(held) }
  }, [identity, key, revision]) // eslint-disable-line react-hooks/exhaustive-deps
  return picture?.identity === identity && picture.key === key ? picture : undefined
}

const portraitResolvers = new WeakMap<CalendarArt, Partial<Record<CalendarPortraitRequest['mode'], ReturnType<typeof createDialoguePortraitResolver>>>>()

function resolvePortrait(art: CalendarArt | undefined, request: CalendarPortraitRequest | undefined) {
  if (!art || !request) return []
  let resolvers = portraitResolvers.get(art)
  if (!resolvers) {
    resolvers = {}
    portraitResolvers.set(art, resolvers)
  }
  let resolve = resolvers[request.mode]
  if (!resolve) {
    const native = [...art.portraits.values()].filter(row => row.mode === request.mode)
    const key = ({ release, actorId, consumer, outfitId }: CalendarPortraitRequest) => [release, actorId, consumer, outfitId].join('/')
    const outfits = new Map<string, DialoguePortraitOutfit & { expressions: Record<string, DialogueFrame> }>()
    for (const row of native) {
      if (row.expressionId !== 'neutral') continue
      const { release, actorId, consumer, outfitId, asset, defaultOutfit } = row
      outfits.set(key(row), { release, actorId, consumer, outfitId, neutral: asset, expressions: {},
        ...(defaultOutfit && { defaultNeutral: true }) })
    }
    for (const row of native) {
      if (row.expressionId !== 'neutral') outfits.get(key(row))!.expressions[row.expressionId] = row.asset
    }
    resolve = createDialoguePortraitResolver([...outfits.values()])
    resolvers[request.mode] = resolve
  }
  return resolve(request).filter(choice => !art.revoked.has(choice.frame.path))
}

export function FullFramePortrait({ request, label, fallback, revision }: {
  request?: CalendarPortraitRequest; label: string; fallback: ReactNode; revision?: string;
}) {
  const art = useCalendarArt(request?.release, revision)
  const identity = request ? [request.mode, request.release, request.actorId, request.outfitId, request.expressionId, request.consumer].join('/') : ''
  const choices = useMemo(() => resolvePortrait(art, request), [art, identity]) // eslint-disable-line react-hooks/exhaustive-deps
  const read = useCallback(async (frame: DialogueFrame) => {
    const file = art?.files.get(frame.path)
    if (!art || !file || art.revoked.has(file.path)) throw new Error('The selected dialogue frame is unavailable.')
    return readCalendarImage(file, art.revision)
  }, [art])
  const first = choices[0]?.frame
  if (!first) return fallback
  return <span className="block h-full max-w-full shrink-0" style={{ aspectRatio: first.width + ' / ' + first.height }} data-full-frame={identity}>
    <SharedPortrait identity={identity + '/' + art!.revision} label={label} choices={choices} read={read}
      fallback={fallback} className="grid size-full place-items-center overflow-hidden" />
  </span>
}

export function PreloadFullFrame({ request, revision }: { request?: CalendarPortraitRequest; revision?: string }) {
  const art = useCalendarArt(request?.release, revision)
  const frame = resolvePortrait(art, request)[0]?.frame
  const file = frame && art?.files.get(frame.path)
  useEffect(() => {
    if (file && art) void readCalendarImage(file, art.revision).catch(() => undefined)
  }, [file, art])
  return null
}

export function useCalendarSplash(request?: CalendarSplashRequest, revision?: string) {
  const art = useCalendarArt(request?.release, revision)
  const identity = request ? [request.mode, request.release, request.dateId, request.venueId, request.sceneId, request.cueId, ...request.participantIds].join('/') : ''
  const file = request && calendarSplash(art, request)
  const files = useMemo(() => file ? [file] : [], [file])
  return useFullFrame(files, identity + '/' + (art?.revision ?? ''), art?.revision)
}

export function PreloadCalendarSplash({ request, revision }: { request?: CalendarSplashRequest; revision?: string }) {
  const art = useCalendarArt(request?.release, revision)
  const asset = request && calendarSplash(art, request)
  useEffect(() => {
    if (asset && art) void readCalendarImage(asset, art.revision).catch(() => undefined)
  }, [asset, art])
  return null
}
