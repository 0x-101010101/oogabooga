import { ChainId } from 'sushi'
import {} from 'viem'
import { bumpOnPercent, fromGweiToWeiHex } from '../Utils'
import { getNetworkConfig } from '../config'
import { Eip1559GasEstimator } from '../gasEstimators/eip1559GasEstimator'
import { LegacyGasEstimaor } from '../gasEstimators/legacyGasEstimator'
import { RpcCaller } from '../rpc'
import type { EstimateOracle, EstimatedGasPrice } from '../types/eip1559'
import type { GasPrice } from '../types/legacyTypes'
import type {
  GasPriceWithEstimate,
  GasPricesWithEstimateInput,
  GasProviderOptions,
  GetGasPriceInput,
  GetTxGasParamsInput,
  GetTxGasParamsRes,
  IGasProvider,
} from '../types/provider'

export class GasEstimatorProvider implements IGasProvider {
  public eip1559: EstimateOracle
  public legacy: LegacyGasEstimaor
  public fetcher: RpcCaller
  private chainId: ChainId

  public constructor(options: GasProviderOptions) {
    this.chainId = options.chainId || ChainId.BERACHAIN_BARTIO
    const defaultRpc =
      options?.defaultRpc ||
      getNetworkConfig(options?.defaultRpc!, this.chainId).rpcUrl

    this.fetcher = new RpcCaller(defaultRpc)
    this.eip1559 = new Eip1559GasEstimator({
      ...options,
      fetcher: this.fetcher,
    } as any)

    this.legacy = new LegacyGasEstimaor({
      ...options,
      fetcher: this.fetcher,
    } as any)
  }

  public async gasPrices(
    payload: GetGasPriceInput = {},
  ): Promise<EstimatedGasPrice | GasPrice> {
    const { fallbackGasPrices, isLegacy = false } = payload
    if (isLegacy) return await this.legacy.gasPrices()
    try {
      return await this.eip1559.estimateFees(fallbackGasPrices?.estimated)
    } catch {
      return await this.legacy.gasPrices()
    }
  }

  public async getTxGasParams(
    payload: GetTxGasParamsInput = {},
  ): Promise<GetTxGasParamsRes> {
    const { fallbackGasPrices, isLegacy = false, bumpPercent = 0 } = payload
    if (isLegacy) {
      const legacyGasPrice = await this.legacy.gasPrices()
      return {
        gasPrice: fromGweiToWeiHex(
          bumpOnPercent(legacyGasPrice['fast'], bumpPercent),
        ),
      }
    }

    try {
      const eipParams = await this.eip1559.estimateFees(
        fallbackGasPrices?.estimated,
      )
      return {
        maxFeePerGas: fromGweiToWeiHex(
          bumpOnPercent(eipParams.maxFeePerGas, bumpPercent),
        ),
        maxPriorityFeePerGas: fromGweiToWeiHex(
          bumpOnPercent(eipParams.maxPriorityFeePerGas, bumpPercent),
        ),
      }
    } catch {
      const legacyGasPrice = await this.legacy.gasPrices()
      return {
        gasPrice: fromGweiToWeiHex(
          bumpOnPercent(legacyGasPrice['fast'], bumpPercent),
        ),
      }
    }
  }

  public async gasPricesWithEstimate(
    payload: GasPricesWithEstimateInput = {},
  ): Promise<GasPriceWithEstimate> {
    const { fallbackGasPrices } = payload
    const estimate = await this.eip1559.estimateFees(
      fallbackGasPrices?.estimated,
    )
    const gasPrices = await this.legacy.gasPrices()

    return {
      estimate,
      gasPrices,
    }
  }
}
