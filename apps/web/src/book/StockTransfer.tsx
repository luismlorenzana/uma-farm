import {
  encodeRegionalSave, goodName, isRegionalSave, movableTownStock, openRegionalSave, parseStockKey,
  regionalFarm, regionalPhaseKey, sendRegionalStock, touched, type RegionTown, workStock,
} from '@farm/domain'
import { useLeave, withParam } from '@luismlorenzana/uma-kit/shell'
import { Button, Sheet } from '@luismlorenzana/uma-kit/ui'
import { useMemo, useRef, useState } from 'react'
import { useLocation } from 'react-router'
import { ItemIcon } from '../items/ItemIcon'
import { commit, useGame } from '../save/game'
import { TownPicker, useValley } from '../world/town-scope'

const field = 'min-h-11 w-full rounded-md border border-hairline-strong bg-panel px-2 text-[14px]'

export default function StockTransfer() {
  const location = useLocation()
  const leave = useLeave()
  const valley = useValley()
  const save = useGame(state => state.save)
  const from = valley?.current
  const view = useMemo(() => save && isRegionalSave(save) && from ? regionalFarm(openRegionalSave(save), from) : null, [save, from])
  const rows = useMemo(() => view ? Object.keys(workStock(view.items)).flatMap(key => {
    const { id, stars } = parseStockKey(key)!
    const count = movableTownStock(view, key)
    return count > 0 ? [{ key, id, name: goodName(id), stars, count }] : []
  }).sort((a, b) => a.name.localeCompare(b.name) || a.stars - b.stars) : [], [view])
  const [destination, setDestination] = useState<RegionTown>()
  const [selected, setSelected] = useState('')
  const [quantity, setQuantity] = useState('1')
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const sending = useRef(false)
  const close = () => leave(withParam(location, 'transfer', null))
  if (!valley) return null
  const farms = valley.names.filter(farm => farm.id !== from)
  const to = farms.find(farm => farm.id === destination) ?? farms[0]
  const lot = rows.find(row => row.key === selected) ?? rows[0]
  const count = Number(quantity)
  const ready = !!lot && Number.isSafeInteger(count) && count >= 1 && count <= lot.count
  async function send() {
    if (sending.current || !save || !isRegionalSave(save) || !from || !to || !lot || !ready) return
    sending.current = true
    setBusy(true)
    setError('')
    setNotice('')
    try {
      if (useGame.getState().save !== save) throw new Error('Stock changed. Review the amounts and try again.')
      const next = sendRegionalStock(openRegionalSave(save), regionalPhaseKey(save.region.turn), from, to.id, lot.key, count)
      await commit(touched(encodeRegionalSave(next), new Date().toISOString()))
      setNotice(`${count} × ${lot.name} ★${lot.stars} sent to ${to.farm}.`)
      setQuantity('1')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The goods couldn’t be sent.')
    } finally {
      sending.current = false
      setBusy(false)
    }
  }
  return <Sheet open title="Send goods" onClose={close} footer={from && lot && to && <Button className="w-full"
    disabled={!ready || busy} onClick={() => void send()} data-send-stock>Send goods</Button>}>
    <div className="space-y-2" data-stock-transfer>
      <p role="status" className="text-[13px]" data-transfer-success>{notice}</p>
      {error && <p role="alert" className="text-[13px] text-danger">{error}</p>}
      {!from ? <p>Send goods during a farm’s daytime pass.</p> : <>
        <p className="text-[13px]">From <b>{valley.names.find(farm => farm.id === from)?.farm}</b> · 0 actions</p>
        {lot && to ? <>
          <div className="grid grid-cols-[auto_1fr] items-center gap-2">
            <span className="text-[13px] font-semibold">To</span>
            <TownPicker names={farms} value={to.id} all={false} farms label="Destination farm" pick={next => {
              if (next !== 'all') setDestination(next)
            }} />
          </div>
          <label className="block text-[13px] font-semibold">Goods
            <select className={field} value={lot.key} onChange={event => { setSelected(event.target.value); setQuantity('1') }}>
              {rows.map(row => <option value={row.key} key={row.key}>{row.name} ★{row.stars} · {row.count} available</option>)}
            </select>
          </label>
          <div className="flex items-center gap-2">
            <ItemIcon id={lot.id} size={34} />
            <label className="flex min-w-0 items-center gap-2 text-[13px] font-semibold">Amount
              <input className={`${field} max-w-24`} type="number" inputMode="numeric" min={1} max={lot.count} step={1}
                value={quantity} onChange={event => setQuantity(event.target.value)} />
            </label>
            <span className="text-[12px] text-ink-soft">{lot.count} free</span>
          </div>
        </> : <p>No goods available to send.</p>}
      </>}
    </div>
  </Sheet>
}
