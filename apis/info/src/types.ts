export type RewardData = {
  tradingReward: number
  oogaBucksReward: number
  totalReward: number
  address: string
  tradeVolume: number
  gudbera: boolean
  superbera: boolean
  genesisbera: boolean
  ramensale: boolean
  fjordsale: boolean
  multiplier: number
  baseReward: number
  swapCount: number
}

export enum Multipliers {
  superbera = 5,
  gudbera = 1.5,
  genesisbera = 1.25,
}
