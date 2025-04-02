import type { Address } from 'viem'

export type VolumeResult = {
  dateBucketSql: Date
  token: Address
  totalVolume: string | null
}

export type PriceResult = {
  address: Address
  block_number: string
  price: string
}

export const timeUnit = ['hour', 'day', 'week', 'month', 'year'] as const
export type TimeUnit = (typeof timeUnit)[number]

export type UserFeesEvent = {
  sender: Address
  inputAmount: bigint
  inputToken: Address
  amountOut: bigint
  outputToken: `0x${string}`
  slippage: bigint
  referralCode: number
  to: Address
  fee: bigint
  executorFee: bigint
  positiveSlippage: bigint
  swapIndex: string
  feeIndex: string
  blockNumber: string
  blockTime: number
  txFrom: string
  txHash: string
}
