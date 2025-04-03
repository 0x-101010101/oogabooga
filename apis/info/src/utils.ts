import { Multipliers, type RewardData } from './types'

export function getUserMultiplier(yser: Partial<RewardData>): number {
  let multiplier = 1

  const isInSale = !!(yser.fjordsale || yser.ramensale)
  if (isInSale) {
    multiplier = 1.1
  }

  if (yser.superbera) {
    multiplier += Multipliers.superbera
  } else if (yser.gudbera) {
    multiplier += Multipliers.gudbera
  } else if (yser.genesisbera) {
    multiplier += Multipliers.genesisbera
  }

  return multiplier
}
