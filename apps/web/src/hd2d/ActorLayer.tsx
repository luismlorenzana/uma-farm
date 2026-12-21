import type { CalendarArtScope, Season } from '@farm/domain'
import { useSeasonToday } from '../master/album-art'
import { useEffect, useRef } from 'react'
import { acquireWalkingArt, type WalkingArt, type WalkingOutfit } from './character-art'
import { routePose, type ActorRoute } from './actor-route'
import type { CharacterSpritePlayer } from '@luismlorenzana/uma-stage/character-player'

interface Figure extends WalkingArt { route: ActorRoute; player: CharacterSpritePlayer }

/** An overlay on a painted location. Layout coordinates are the image's normalized feet positions. */
export function ActorLayer({ actors, outfit, height = 38, oneWay = false, standing = false, scope, consumer, season: suppliedSeason,
  onActivate }: {
  actors: readonly (ActorRoute & { name?: string; anchor?: string; outfit?: WalkingOutfit })[]; outfit: WalkingOutfit; height?: number;
  oneWay?: boolean; standing?: boolean; scope?: CalendarArtScope; consumer?: string; season?: Season; onActivate?(actor: string): void;
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  const valleySeason = useSeasonToday()
  const season = suppliedSeason ?? valleySeason
  const hitTargets = useRef(new Map<string, HTMLButtonElement>())
  const activate = useRef(onActivate)
  activate.current = onActivate
  const release = scope?.release
  const mode = scope?.mode
  const signature = JSON.stringify(actors)
  useEffect(() => {
    const canvas = ref.current
    if (!canvas || signature === '[]' || typeof CanvasRenderingContext2D === 'undefined') return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const routes = JSON.parse(signature) as (ActorRoute & { outfit?: WalkingOutfit })[]
    const animated = routes.some(row => row.start[0] !== row.stop[0] || row.start[1] !== row.stop[1])
    const leases: ReturnType<typeof acquireWalkingArt>[] = []
    const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
    const figures: Figure[] = []
    let disposed = false, pending = 0, time = 0, last: number | null = null
    let shown = typeof IntersectionObserver === 'undefined'
    const frame = (now: number) => {
      pending = 0
      if (disposed) return
      const delta = last === null ? 0 : Math.min(now - last, 80)
      time += delta
      last = now
      const scale = Math.min(window.devicePixelRatio || 1, 2)
      const width = Math.round(canvas.clientWidth * scale)
      const tall = Math.round(canvas.clientHeight * scale)
      if (canvas.width !== width) canvas.width = width
      if (canvas.height !== tall) canvas.height = tall
      ctx.clearRect(0, 0, width, tall)
      ctx.imageSmoothingEnabled = false
      const positions = routes.map((route, index) => {
        const idle = standing || reduced || (route.start[0] === route.stop[0] && route.start[1] === route.stop[1])
        const pose = idle ? { x: route.stop[0], y: route.stop[1], facing: route.facing ?? 'front' as const, moving: false } :
          routePose(route, time, oneWay ? 0 : index * 740, oneWay)
        return { route, pose }
      }).sort((a, b) => a.pose.y - b.pose.y)
      for (const { route, pose } of positions) {
        const hit = hitTargets.current.get(route.id)
        if (hit) {
          hit.style.left = pose.x * 100 + '%'
          hit.style.top = pose.y * 100 + '%'
          hit.style.zIndex = String(1 + Math.round(pose.y * 100))
        }
        const figure = figures.find(item => item.route.id === route.id)
        if (!figure) continue
        const { cell, foot } = figure.sprite
        const ratio = height * scale / cell.height
        const crop = figure.player.update(delta, pose.facing, pose.moving)
        ctx.drawImage(figure.image, crop.x, crop.y, cell.width, cell.height,
          Math.round(width * pose.x - foot.x * ratio), Math.round(tall * pose.y - foot.y * ratio), cell.width * ratio, height * scale)
      }
      if (!standing && !reduced && animated && (!oneWay || time < 2600)) schedule()
    }
    const schedule = () => {
      if (!pending && shown && !document.hidden && !disposed) pending = requestAnimationFrame(frame)
    }
    const open = () => {
      if (leases.length || !shown || document.hidden) return
      routes.forEach((row, index) => {
        const lease = acquireWalkingArt(row.id, row.outfit ?? outfit, season, consumer, mode && release ? { mode, release } : undefined)
        leases.push(lease)
        void lease.ready.then(async art => {
          if (disposed || !art) return
          const { CharacterSpritePlayer } = await import('@luismlorenzana/uma-stage/character-player')
          if (disposed) return
          figures.push({ ...art, route: routes[index]!, player: new CharacterSpritePlayer(art.sprite) })
          canvas.dataset.walkingActors = String(figures.length)
          const button = hitTargets.current.get(row.id)
          if (button) button.dataset.calendarSprite = 'ready'
          schedule()
        }).catch(() => undefined)
      })
    }
    const visibility = () => {
      last = null
      if (!shown || document.hidden) { cancelAnimationFrame(pending); pending = 0 }
      else { open(); schedule() }
    }
    const watch = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(([entry]) => {
      shown = !!entry?.isIntersecting
      visibility()
    })
    watch?.observe(canvas)
    const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(schedule)
    resize?.observe(canvas)
    document.addEventListener('visibilitychange', visibility)
    visibility()
    return () => {
      disposed = true
      cancelAnimationFrame(pending)
      document.removeEventListener('visibilitychange', visibility)
      watch?.disconnect()
      resize?.disconnect()
      for (const lease of leases) lease.release()
      for (const button of hitTargets.current.values()) delete button.dataset.calendarSprite
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      delete canvas.dataset.walkingActors
    }
  }, [signature, outfit, season, height, oneWay, standing, mode, release, consumer])
  return <div className="pointer-events-none absolute inset-0 z-[1]" data-calendar-actors={consumer}>
    <canvas ref={ref} aria-hidden="true" className="absolute inset-0 size-full" />
    {onActivate && actors.map(actor => <button key={actor.id} ref={node => {
      if (node) hitTargets.current.set(actor.id, node); else hitTargets.current.delete(actor.id)
    }} type="button" aria-label={actor.name ?? actor.id} data-calendar-actor={actor.id} data-calendar-anchor={actor.anchor}
      className="pointer-events-auto group absolute grid size-11 -translate-x-1/2 -translate-y-full place-items-end justify-center rounded-sm"
      style={{ left: actor.stop[0] * 100 + '%', top: actor.stop[1] * 100 + '%' }} onClick={() => activate.current?.(actor.id)}>
      <span aria-hidden="true" className="grid size-7 place-items-center rounded-full border border-white/70 bg-slate-700 text-xs font-bold text-white group-data-[calendar-sprite=ready]:invisible">
        {actor.name?.slice(0, 1) ?? '•'}
      </span>
    </button>)}
  </div>
}
