// The bin's and the shop's sheets, drawn within the kit's `Sheet`. The bin (`?sheet=bin`,
// from the shipping bin on the map and the gold chip): today's lines with Take back (free), the night's estimate, and
// Ship, which opens the Warehouse to pick a crate from: one action ships it. The shop (`?sheet=shop`), in town: its
// lines on the kit's ExchangeRows, bought with gold once you've gone into town today, and its Recipes shelf once the Kitchen
// stands (a recipe for the Kitchen, known for good); before that, Go into town.
import { actionsLeft, crateWorth, dishName, goToTown, goodCount, goodName, surplusCrate, shipSuggestedSurplus, kitchenBuilt, recipeLock, recipeShelf, recipeWords, shopLines, type FarmSave, type ShopLine } from '@farm/domain'
import { ExchangeRows } from '@luismlorenzana/uma-kit/places'
import { Button, Sheet } from '@luismlorenzana/uma-kit/ui'
import { GuideButton } from '../guide/Guide'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { ItemIcon } from '../items/ItemIcon'
import { useLoopSave } from '../save/game'
import { GoldMark } from '../shell/Gold'
import { buyLine, intoTown, takeBackLine } from './actions'
import { buyTheRecipe } from './kitchen-actions'
import { changeHomestead } from './homestead-actions'
import { buy, lineOpen, recordPurchase } from '@farm/domain'
import { CreditPurchase } from './CreditPurchase'
import { ValleyIcon } from '../world/ValleyIcon'
import { farmHref, useFarmScope, withTownScope } from '../world/town-scope'
import { FarmContext } from '../world/FarmContext'
import { binView, easedWords, goldWords, saleWords, shopRows } from './goods-view'

/** The Warehouse to pick a crate from: one action ships it. */
export const PICK_PATH = '/warehouse?pick=bin'

const errorWords = (err: unknown): string => (err instanceof Error ? err.message : 'That didn’t work. Try again.')

/** The shipping bin. */
export function BinSheet({ onClose }: { onClose: () => void }) {
  const current = useLoopSave()
  const scope = useFarmScope('town-1')
  const save = scope.active ? current : scope.farm
  const navigate = useNavigate()
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  if (!save) return null
  const view = binView(save)
  const suggested = surplusCrate(save, true)
  const approve = () => {
    if (!scope.active) return
    setBusy(true)
    setError(null)
    void changeHomestead(shipSuggestedSurplus).catch((err: unknown) => setError(errorWords(err))).finally(() => setBusy(false))
  }
  const back = (id: string, stars: number, count: number) => {
    if (!scope.active) return
    setBusy(true)
    setError(null)
    takeBackLine(id, stars, count).catch((err: unknown) => setError(errorWords(err))).finally(() => setBusy(false))
  }
  return (
    <Sheet
      open
      onClose={onClose}
      title="Shipping bin"
      label="The shipping bin"
      footer={scope.active && <Button className="w-full" onClick={() => navigate(withTownScope(PICK_PATH, scope.town), { state: { back: true } })} data-action="ship">Ship · 1 action</Button>}
    >
      <div className="space-y-3 pb-1" data-bin>
        <FarmContext changeTown />
        <div className="flex items-center justify-between gap-2">
          <p className="valley-title font-display text-[18px] font-semibold" data-estimate={view.total}>
            <ValleyIcon symbol="ship" />{view.lines.length > 0 ? `About ${goldWords(view.total)} tonight` : 'Empty'}
          </p>
          <GuideButton topic="economy" title="The shipping bin" label="How the bin works">
            <p>Pick what to ship from the Warehouse: one action ships the lot. It pays tonight, when you end the day.</p>
            <p>A good pays its price × its stars: ★1 ×1 up to ★5 ×2. The season’s demand adds 20%.</p>
            <p>Past 50 of one good in a night, each 50 more sells 10% lower, down to half. It stays eased a few days, back a step a night.</p>
            <p>Take anything back until the night, free. Seeds don’t sell.</p>
          </GuideButton>
        </div>
        {suggested.length > 0 && <details className="rounded-md border border-hairline p-2 text-[13px]">
          <summary className="min-h-11 cursor-pointer font-semibold">Suggested surplus · {goldWords(crateWorth(save, suggested))}</summary>
          <ul className="mb-2">{suggested.map(line => <li key={`${line.id}@${line.stars}`}>{line.count} × {goodName(line.id)} · ★{line.stars}</li>)}</ul>
          {scope.active && <Button disabled={busy || actionsLeft(save) < 1} onClick={approve} data-action="ship-suggested">Ship suggested crate · 1 action</Button>}
        </details>}
        {view.lines.length === 0 && scope.active && <p className="text-[14px] text-ink-soft">Tap Ship to pick goods. They pay tonight.</p>}
        {view.lines.length > 0 && (
          <ul className="divide-y divide-hairline rounded-md border border-hairline" aria-label="In the bin">
            {view.lines.map((line) => (
              <li key={`${line.id}@${line.stars}`} className="flex min-h-14 items-center gap-2.5 px-2.5 py-1.5" data-bin-line={`${line.id}@${line.stars}`}>
                <ItemIcon id={line.id} size={32} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-semibold">{saleWords(line)}</span>
                  <span className="flex items-center gap-1.5 text-[12px] text-ink-soft">
                    {goldWords(line.gold)}
                    {line.demand && <span className="rounded-full bg-success/15 px-1.5 font-semibold text-success" data-demand>In demand</span>}
                    {line.eased !== undefined && <span className="rounded-full bg-warning/15 px-1.5 font-semibold text-warning" data-eased={line.eased}>{easedWords(line.eased)}</span>}
                  </span>
                </span>
                {scope.active && <Button variant="secondary" size="sm" disabled={busy} onClick={() => back(line.id, line.stars, line.count)} data-action="take-back">Take back</Button>}
              </li>
            ))}
          </ul>
        )}
        {error && <p role="status" className="text-[13px] text-danger">{error}</p>}
      </div>
    </Sheet>
  )
}

/** The shop's lines: each with its price and gate, a quantity, and Buy · 180g, refused when gold is short. */
export function ShopList({ save, lines, readOnly = false }: { save: FarmSave; lines: readonly ShopLine[]; readOnly?: boolean }) {
  const rows = shopRows(save, lines)
  if (rows.length === 0) return <p className="py-2 text-[15px] text-ink-soft" data-shop-empty>Nothing for sale yet.</p>
  return (<>
    <ExchangeRows
      rows={rows.map((row) => ({
        key: row.line.id, icon: <ItemIcon id={row.line.id} size={32} />, name: row.name, price: { mark: <GoldMark />, amount: row.line.price },
        disabled: readOnly || row.gate !== null,
        detail: <>
          <span className="font-semibold tabular-nums" data-shop-held={row.line.id}>{goodCount(save.items, row.line.id).toLocaleString('en-US')} held</span>
          {row.season && <> · {row.season}</>}
          {row.gate && <span className="block">{row.gate}</span>}
        </>,
      }))}
      balance={save.gold}
      onBuy={async (picked, qty) => {
        if (readOnly) return
        const line = rows.find((row) => row.line.id === picked.key)!.line
        await buyLine(line, qty, save.farmScope)
      }}
      words={{ buy: 'Buy {n} ·', short: 'Need {n}g more', cantBuy: 'Couldn’t buy.' }}
    />
    {!readOnly && <SeedCredit save={save} lines={lines.filter(line => lineOpen(save, line))} />}
  </>)
}

function SeedCredit({ save, lines }: { save: FarmSave; lines: readonly ShopLine[] }) {
  const [id, select] = useState('')
  const [count, setCount] = useState(10)
  const line = lines.find(row => row.id === id) ?? lines[0]
  if (!line) return null
  const title = `${count} × ${goodName(line.id)}`
  return <details className="mt-2 space-y-2 rounded-md border border-hairline p-2 text-[13px]">
    <summary className="min-h-11 cursor-pointer font-semibold">Finance seed purchases</summary>
    <select aria-label="Seed to finance" className="min-h-11 w-full bg-panel" value={line.id} onChange={event => select(event.currentTarget.value)}>
      {lines.map(row => <option key={row.id} value={row.id}>{goodName(row.id)}</option>)}
    </select>
    <p className="tabular-nums text-ink-soft">{goodCount(save.items, line.id).toLocaleString('en-US')} held</p>
    <label>Quantity <input className="min-h-11 w-20 border border-hairline bg-panel px-2" type="number" min="1" max="99"
      value={count} onChange={event => setCount(Number(event.currentTarget.value))} /></label>
    <CreditPurchase save={save} title={title} cost={line.price * count}
      lock={Number.isSafeInteger(count) && count > 0 && count <= 99 && (save.today.town || !!save.farmScope) ? null : 'Choose a quantity from 1 to 99.'}
      order={s => {
        if (save.farmScope && s.farmScope !== save.farmScope) throw new Error('This town’s daytime pass has ended.')
        const current = shopLines(s).find(row => row.id === line.id)
        if (!current || current.price !== line.price) throw new Error('The shop changed. Review the new quote.')
        return recordPurchase(buy(s.farmScope ? goToTown(s) : s, current, count), title, current.price * count)
      }} />
  </details>
}

/** The shop, in town: it lists the season's seeds once you've gone into town today, and its Recipes shelf once the
 * Kitchen stands; before that, Go into town. */
export function ShopSheet({ onClose }: { onClose: () => void }) {
  const current = useLoopSave()
  const scope = useFarmScope('town-1')
  const save = scope.active ? current : scope.farm
  if (!save) return null
  return (
    <Sheet open onClose={onClose} title={scope.name ? `Shop · ${scope.name.name}` : 'Shop'} label="The shop">
      <div className="space-y-3 pb-1" data-shop data-shop-town={scope.town}>
        <FarmContext changeTown />
        {scope.name && <p className="text-sm text-ink-soft">Purchases go to {scope.name.farm}. {!scope.active && 'Buy during this town’s daytime pass.'}</p>}
        {scope.town && <nav aria-label="Other counters" className="flex flex-wrap gap-2 text-sm font-semibold">
          <Link className="flex min-h-11 items-center gap-1" state={{ back: true }} to={scope.active
            ? withTownScope('/town?at=rancher&sheet=rancher', scope.town) : farmHref(scope.town, 'animals')}>
            <ValleyIcon symbol="animal" /> {scope.active ? 'Animals & feed' : 'View barns'}
          </Link>
        </nav>}
        <div className="flex justify-end"><GuideButton topic="shop" label="How the shop works" /></div>
        {!scope.active ? <ShopList save={save} lines={shopLines(save)} readOnly /> : scope.town || save.today.town ? (
          <>
            <ShopList save={save} lines={shopLines(save)} />
            <RecipeShelf save={save} />
          </>
        ) : <IntoTown />}
      </div>
    </Sheet>
  )
}

/** The Recipes shelf, once the Kitchen stands: every recipe not known yet, kind by kind, each with what it takes, its
 * price and Buy (free once in town); a recipe is known for good. */
export function RecipeShelf({ save }: { save: FarmSave }) {
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const shelf = recipeShelf(save)
  if (!kitchenBuilt(save)) return null
  const buy = (dish: string) => {
    setBusy(true)
    setError(null)
    buyTheRecipe(dish, save.farmScope).catch((err: unknown) => setError(errorWords(err))).finally(() => setBusy(false))
  }
  return (
    <section className="space-y-1" aria-label="Recipes" data-recipe-shelf={shelf.length}>
      <h3 className="text-micro">Recipes · for the Kitchen</h3>
      {error && <p role="status" className="text-[13px] text-danger">{error}</p>}
      {shelf.length === 0 ? <p className="text-[14px] text-ink-soft">You know every recipe.</p> : (
        <ul className="divide-y divide-hairline rounded-md border border-hairline">
          {shelf.map((r) => {
            const lock = recipeLock(save.farmScope ? goToTown(save) : save, r.dish)
            return (
              <li key={r.dish} className="flex min-h-12 items-center gap-2 px-2 py-1" data-shelf-recipe={r.dish}>
                <ItemIcon id={r.dish} size={32} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-semibold">{dishName(r.dish)}</span>
                  <span className="block truncate text-[12px] text-ink-soft">{recipeWords(r.dish)}</span>
                </span>
                <Button size="sm" disabled={busy || lock !== null} onClick={() => buy(r.dish)} data-action="buy-recipe" data-why={lock ?? undefined}>
                  {r.price.toLocaleString('en-US')}g
                </Button>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

/** A free visit from the shop shortcut, or a retry after arrival fails. */
export function IntoTown({ line = 'The shop is in town.' }: { line?: string }) {
  const [error, setError] = useState<string | null>(null)
  return (
    <div className="space-y-2 py-1" data-into-town>
      <p className="text-[15px]">{line}</p>
      <Button className="w-full" onClick={() => void intoTown().catch((err: unknown) => setError(errorWords(err)))} data-action="into-town">
        Go into town · Free
      </Button>
      {error && <p role="status" className="text-[13px] text-danger">{error}</p>}
    </div>
  )
}
