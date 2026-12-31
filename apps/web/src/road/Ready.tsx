// The city's readiness beside a chapter whose fight is on two fronts (docs/city.md, "Upkeep"): what's kept up, store by store, which
// adds to the fight's one Light. The road's op and the book's stronghold and finale show the same note from the same rule.
import { readiness, type StoresView } from '@farm/rules/world'
import { WORDS as W } from './words'

export function ReadyNote({ view }: { view: StoresView | undefined }) {
  return <small className="rd-ready" data-ready>{W.ready(readiness(view).rows.map((row) => `${W.stores[row.store]} ${row.ok ? '✓' : '✗'}`).join(' · '))}</small>
}
