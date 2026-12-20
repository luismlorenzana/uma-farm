import { isFarmBaseOutfit, type TierFile } from '@farm/domain'
import { useEffect, useState, type ReactNode } from 'react'
import { CONTENT } from '../content/client'
import { useMaster } from '../master/master'

export function useBaseArt(id: string | null) {
  const master = useMaster()
  return master.status === 'ready' && id ? master.view.plates?.get(id) : undefined
}

export const plateOutfit = (outfit: string) => {
  const standard = outfit === 'kimono' || outfit === 'dinner' ? 'garden-party' : outfit
  return isFarmBaseOutfit(standard) ? standard : null
}

export function BaseArtPlate({ file, label, fallback, className }: {
  file: TierFile; label: string; fallback: ReactNode; className: string
}) {
  const [url, setUrl] = useState<{ path: string; value: string }>()
  const [failed, setFailed] = useState<string>()
  useEffect(() => {
    let mounted = true
    let objectUrl: string | undefined
    const path = 'regional/' + file.path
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
