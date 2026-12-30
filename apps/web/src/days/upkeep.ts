// docs/city.md, "Upkeep: power, lantern fuel and the budget". The city's stores, on uma-life's shared engine: it settles them on
// Life's new day by the dial you set, counts the days a store runs short, and never ends the game. The numbers are the rules'.
import { UPKEEP } from '@farm/rules/world'
import { stores, type StoresConfig } from '@luismlorenzana/uma-life'

export const upkeep = stores(UPKEEP as unknown as StoresConfig)
