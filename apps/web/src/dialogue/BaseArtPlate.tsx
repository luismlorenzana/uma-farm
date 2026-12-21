import type { TierFile } from '@farm/domain'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { regionalPackPath } from '../app/valley-profile'
import { CONTENT } from '../content/client'
import { useMaster } from '../master/master'

export function useBaseArt(id: string | null) {
  const master = useMaster()
  const plates = master.status === 'ready' && id ? master.view.plates?.get(id) : undefined
  const retired = master.status === 'ready' ? master.view.derived?.retired : undefined
  return useMemo(() => {
    if (!plates || !retired?.size) return plates
    const visible = new Map([...plates].filter(([, file]) => !retired.has(file.sha256)))
    return visible.size ? visible : undefined
  }, [plates, retired])
}

export function BaseArtPlate({ file, label, fallback, className }: {
  file: TierFile; label: string; fallback: ReactNode; className: string
}) {
  const [url, setUrl] = useState<{ path: string; value: string }>()
  const [failed, setFailed] = useState<string>()
  useEffect(() => {
    let mounted = true
    let objectUrl: string | undefined
    const path = regionalPackPath(file.path)
    void CONTENT.pack(path, { ...file, path }).then(bytes => {
      if (!mounted) return
      objectUrl = URL.createObjectURL(new Blob([Uint8Array.from(bytes)], { type: 'image/png' }))
      setUrl({ path: file.path, value: objectUrl })
    }).catch(() => undefined)
    return () => {
      mounted = false
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [file])
  return url?.path === file.path && url.value !== failed
    ? <img src={url.value} alt={label} onError={() => setFailed(url.value)} className={className} draggable={false} data-base-art />
    : fallback
}
