import { derivedNeutralPath, type DerivedNeutral } from '@farm/domain'
import { useEffect, useState, type ReactNode } from 'react'
import { regionalPackPath } from '../app/valley-profile'
import { CONTENT } from '../content/client'

export function DerivedNeutralBust({ file, fallback, label }: {
  file: DerivedNeutral; fallback: ReactNode; label: string
}) {
  const [image, setImage] = useState<{ sha256: string; url: string }>()
  const [failed, setFailed] = useState<string>()
  const { sha256, bytes } = file
  useEffect(() => {
    const path = regionalPackPath(derivedNeutralPath(sha256))
    let mounted = true
    let url: string | undefined
    void CONTENT.pack(path, { path, sha256, bytes }).then(data => {
      if (!mounted) return
      url = URL.createObjectURL(new Blob([Uint8Array.from(data)], { type: 'image/webp' }))
      setImage({ sha256, url })
    }).catch(() => undefined)
    return () => {
      mounted = false
      if (url) URL.revokeObjectURL(url)
    }
  }, [sha256, bytes])
  if (image?.sha256 !== sha256 || failed === image.url) return fallback
  return <img alt={label} src={image.url} data-bust-art="derived-neutral"
    className="block h-full w-auto max-w-full object-contain select-none" draggable={false} onError={() => setFailed(image.url)} />
}
