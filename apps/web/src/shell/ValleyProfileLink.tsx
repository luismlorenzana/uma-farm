import { useEffect, useState } from 'react'
import { officialValley, OFFICIAL_VALLEY_PATH } from '../app/valley-profile'
import { CONTENT } from '../content/client'

export default function ValleyProfileLink() {
  const [ready, setReady] = useState(officialValley)
  useEffect(() => {
    if (officialValley) return
    let live = true
    void CONTENT.pack('regional-official/active.json').then(bytes => {
      if (live && JSON.parse(new TextDecoder().decode(bytes)).family === 'official') setReady(true)
    }).catch(() => undefined)
    return () => { live = false }
  }, [])
  return ready ? <a className="mt-3 flex min-h-11 items-center rounded-md border border-hairline px-3 text-sm font-semibold"
    href={officialValley ? '/' : OFFICIAL_VALLEY_PATH}>{officialValley ? 'Previous Valley' : 'New Valley'}</a> : null
}
