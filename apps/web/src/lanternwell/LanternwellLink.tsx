import { Link } from 'react-router'
import { tabHref } from './model'

export default function LanternwellLink() {
  return <Link className="mt-3 flex min-h-11 items-center rounded-md border border-hairline px-3 text-sm font-semibold"
    to={tabHref('home')}>Lanternwell</Link>
}
