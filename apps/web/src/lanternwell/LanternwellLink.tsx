import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { loadLanternwell } from './delivery'
import { tabHref } from './model'

export default function LanternwellLink() {
  const [visible, setVisible] = useState(import.meta.env.DEV)
  useEffect(() => {
    if (import.meta.env.DEV) return
    let active = true
    void loadLanternwell().then(catalog => { if (active) setVisible(!!catalog) }, () => {})
    return () => { active = false }
  }, [])
  return visible && <Link className="mt-3 flex min-h-11 items-center rounded-md border border-hairline px-3 text-sm font-semibold"
    to={tabHref('home')}>Lanternwell preview</Link>
}
