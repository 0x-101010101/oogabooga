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

type Config = Required<LegacyOptions>

export abstract class LegacyEstimator {
  static normalize: (_gas: GasPrice) => GasPrice
  static getCategorize: (gasPrice: number) => GasPrice
  static getMultipliedPrices: (gasPrice: number) => GasPrice
  static getMedianGasPrice: (gasPrices: GasPrice[]) => GasPrice
  static getGasPriceFromResponse: (
    payload: GetGasPriceFromRespInput,
  ) => Promise<number>

  public abstract configuration: Config
  public abstract lastGasPrice: GasPrice
  public abstract onChainOracles: OnChainOracles
  public abstract offChainOracles: OffChainOracles

  public abstract removeOnChainOracle(name: string): void
  public abstract removeOffChainOracle(name: string): void
  public abstract addOnChainOracle(oracle: OnChainOracle): void
  public abstract addOffChainOracle(oracle: OffChainOracle): void

  public abstract fetchGasPriceFromRpc: () => Promise<number>
  public abstract fetchGasPricesOnChain: () => Promise<number>
  public abstract fetchMedianGasPriceOffChain: () => Promise<GasPrice>
  public abstract askOracle: (oracle: OffChainOracle) => Promise<GasPrice>
  public abstract fetchGasPricesOffChain: (
    shouldGetMedian?: boolean,
  ) => Promise<GasPrice>
  public abstract gasPrices: (
    fallbackGasPrices?: GasPrice,
    shouldGetMedian?: boolean,
  ) => Promise<GasPrice>
}
