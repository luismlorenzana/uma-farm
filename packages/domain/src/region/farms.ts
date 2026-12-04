import { parseStockKey, addGoods, takeGoods } from '../save/warehouse'
import { SaveRuleError } from '../save/rules'
import { newSave, type FarmSave } from '../save/v4'
import type { RegionTown } from './turn'

export const TOWN_FARM_FIELDS = [
  'items', 'bin', 'fields', 'loads', 'crops', 'ranch', 'places', 'buildings', 'tools', 'workshops', 'board', 'forge',
] as const satisfies readonly (keyof FarmSave)[]

export type TownFarm = Pick<FarmSave, typeof TOWN_FARM_FIELDS[number]> & { farm: Omit<FarmSave['farm'], 'loans'> }
export type TownFarms = Partial<Record<RegionTown, TownFarm>>

/** Wallet-related records follow the valley across farm switches. Shipping and rank counters stay local. */
export function withValleyFinances(local: FarmSave['farm'], shared: FarmSave['farm']): FarmSave['farm'] {
  const sequence = shared.counts['credit-sequence']
  return {
    ...local, loans: shared.loans, owed: shared.owed, short: shared.short, income: shared.income,
    accounts: shared.accounts, financeLog: shared.financeLog,
    counts: sequence === undefined ? local.counts : { ...local.counts, 'credit-sequence': sequence },
  }
}

/** The account wallet and loans, relationships, rooms, and civil calendar stay above the individual farms. */
export function farmForTown(save: FarmSave): TownFarm {
  const { loans: _, ...farm } = save.farm
  return { ...Object.fromEntries(TOWN_FARM_FIELDS.map(key => [key, save[key]])) as Pick<FarmSave, typeof TOWN_FARM_FIELDS[number]>, farm }
}

export function startTownFarms(save: FarmSave, towns: readonly RegionTown[]): TownFarms {
  return Object.fromEntries(towns.map(town => [town, farmForTown(town === 'town-1' ? save
    : newSave(save.account.uid + ':' + town, save.account.createdAt))]))
}

/** An ordinary farm rule can use the town's fields with the account's shared context. */
export function withTownFarm(save: FarmSave, town: TownFarm): FarmSave {
  const { farm, ...local } = town
  return { ...save, ...local, farm: { ...farm, loans: save.farm.loans } }
}

/** A transfer updates both warehouses together and preserves the exact grade. */
export function transferTownStock(
  farms: TownFarms, from: RegionTown, to: RegionTown, stock: string, amount: number,
): TownFarms {
  const source = farms[from], destination = farms[to], key = parseStockKey(stock)
  if (!source || !destination || from === to || !key) throw new SaveRuleError('bad-job', 'Choose two different active farms and a grade of stock.')
  if (!Number.isSafeInteger(amount) || amount <= 0) throw new SaveRuleError('bad-count', 'Choose a positive whole quantity.')
  const sent = takeGoods(source.items, key.id, key.stars, amount)
  const received = addGoods(destination.items, key.id, key.stars, amount)
  return { ...farms, [from]: { ...source, items: sent }, [to]: { ...destination, items: received } }
}
