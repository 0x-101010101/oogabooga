import type { RpcCaller } from '../rpc'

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
