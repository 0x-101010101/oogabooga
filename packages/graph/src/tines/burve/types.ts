import type { Address } from 'viem'
import type { RToken } from '../types'
import type { MultiPool } from './MultiPool'

export const MAX_TOKENS = 16
export const MIN_CLOSURE_ID = 3
export const NOM_BALANCE_DE_MINIMUS = 100000000n // 1e8 * 1e18
export const ONE_18 = 1000000000000000000n
export const MIN_SWAP_AMOUNT = 16000000000n // 16e8 * 1e18

export type MultiPoolMetadata = {
  address: Address
  tokens: RToken[]
  vaults: VaultMetadata[]
}

export type VaultMetadata = {
  // Address of the vault
  address: Address
  // Total amount of the underlying asset
  totalAssets: bigint
  // Dolomite market id
  dolomiteMarketId: bigint
  // Has withdraw limit
  hasWithdrawLimit: boolean
}

export type ClosureConstructorParams = {
  cid: number
  balances: BurveBalances
  target: bigint
  multiPool: MultiPool
}

export type MultiPoolConstructorParams = {
  metadata: MultiPoolMetadata
  adjustor: IAdjustor
  es: bigint[]
  taxes: number[][]
  closures: Omit<ClosureConstructorParams, 'multiPool'>[]
  blackListedClosures?: Set<number>
}

export type ClosureState = {
  cid: number
  balances: bigint[] & { length: typeof MAX_TOKENS }
  target: bigint
}

export interface IAdjustor {
  toNominal(token: RToken, real: bigint, roundUp: boolean): bigint

  toReal(token: RToken, nominal: bigint, roundUp: boolean): bigint
}

export type BurveBalances = bigint[] & { length: typeof MAX_TOKENS }
