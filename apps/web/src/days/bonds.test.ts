// docs/life.md, "Bonds in the Farm": the table's numbers are the code's, so the page can't drift from the game.
import { readFileSync } from 'node:fs'
import { NUMBERS } from '@farm/rules/battle'
import { FARM_TUNING, GATHER } from '@farm/rules/world'
import { DEFAULT_TUNING } from '@luismlorenzana/uma-life'
import { describe, expect, it } from 'vitest'

const page = readFileSync(`${import.meta.dirname}/../../../../docs/life.md`, 'utf8')
const row = (way: string) => page.split('\n').find((line) => line.startsWith(`| **${way}**`)) ?? ''

describe('the Farm\'s bonds on one page (docs/life.md)', () => {
  it('fills by the Farm\'s own table', () => {
    const fill = row('Time together fills her Spark')
    expect(fill).toContain(`A talk ${DEFAULT_TUNING.bar.talk}`); expect(fill).toContain(`a meal **${FARM_TUNING.bar.eat}**`)
    expect(fill).toContain(`supper **${FARM_TUNING.bar.supper}**`); expect(fill).toContain(`a festival **${FARM_TUNING.bar.festival}**`)
    expect(fill).toContain(`an evening out ${DEFAULT_TUNING.bar.out}`)
  })
  it('spends by the battle spec\'s numbers', () => {
    expect(row('A night spends it')).toContain(`A fight ${NUMBERS.spark.fight}, a boss ${NUMBERS.spark.boss}, a Duo Bloom ${NUMBERS.spark.duo}`)
  })
  it('says what the shift and the garden menu give', () => {
    expect(row('An evening\'s shift together')).toContain(`Supper's ${FARM_TUNING.bar.supper}, +${GATHER.shift.budget} the budget, +${GATHER.shift.standing}`)
    expect(row('The café\'s garden menu')).toContain(`${GATHER.menu.crop} of the gardens' crop; +${GATHER.menu.suppers} supper`)
  })
})
