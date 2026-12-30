// docs/city.md, "Upkeep: power, lantern fuel and the budget" and "Gathering". The city's stores, on uma-life's shared engine: it
// settles them on Life's new day by the dial you set, counts the days a store runs short, and never ends the game. The Farm's own
// gathering rides on it: the market, the gardens, the shops' rest days, and what the city's other rules pay or bring.
import { farmStores, UPKEEP } from '@farm/rules/world'
import { stores, type StoresConfig } from '@luismlorenzana/uma-life'

export const upkeep = farmStores(stores(UPKEEP as unknown as StoresConfig))
