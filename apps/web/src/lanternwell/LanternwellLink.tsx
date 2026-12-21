import { tabHref } from './model'

export default function LanternwellLink() {
  return <a className="mt-3 flex min-h-11 items-center rounded-md border border-hairline px-3 text-sm font-semibold"
    href={tabHref('home')}>Lanternwell</a>
}
