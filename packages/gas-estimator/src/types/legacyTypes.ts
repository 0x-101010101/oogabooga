import type { RpcCaller } from '../rpc'
// type GasPrice = Record<'instant' | 'fast' | 'standard' | 'low', number>

export type OffChainOracle = {
  url: string
  name: string
  denominator: number
  lowPropertyName: string
  fastPropertyName: string
  instantPropertyName: string
  standardPropertyName: string
  additionalDataProperty: string | null
}

export type OffChainOracles = Record<string, OffChainOracle>

export type OnChainOracle = {
  name: string
  rpc?: string
  contract: string
  callData: string
  denominator: string
}

export type OnChainOracles = Record<string, OnChainOracle>

export type AllOracles = {
  onChainOracles: OnChainOracles
  offChainOracles: OffChainOracles
}

export type NetworkConfig = Record<number, AllOracles>

export type GasPriceKey = 'instant' | 'fast' | 'standard' | 'low'
export type GasPrice = Record<GasPriceKey, number>

export type LegacyOptions = {
  chainId: number | undefined
  timeout: number
  blockTime: number
  defaultRpc: string
  shouldCache: boolean
  fallbackGasPrices: GasPrice
}

export type LegacyOptionsPayload = LegacyOptions & {
  fetcher: RpcCaller
}

export type GetGasPriceFromRespInput = {
  fetcherName: string
  response: string | number
  denominator?: number | string
}
