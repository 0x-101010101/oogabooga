import { ChainId } from 'sushi'
import { formatUnits, toHex } from 'viem'
import { bumpOnPercent } from '../Utils'
import { getNetworkConfig } from '../config'
import { Eip1559GasEstimator } from '../gasEstimators/eip1559GasEstimator'
import { RpcCaller } from '../rpc'
import type { EstimateOracle, EstimatedGasPrice } from '../types/eip1559'
import type {
  GasOracleOptions,
  GetGasPriceInput,
  GetTxGasParamsInput,
  GetTxGasParamsRes,
  OracleProvider,
} from '../types/provider'

export class GasEstimatorProvider implements OracleProvider {
  public eip1559: EstimateOracle
  public fetcher: RpcCaller
  private chainId: ChainId

  public constructor(options: GasOracleOptions) {
    this.chainId = options.chainId || ChainId.BERACHAIN_BARTIO
    const defaultRpc =
      options?.defaultRpc ||
      getNetworkConfig(options?.defaultRpc!, this.chainId).rpcUrl

    this.fetcher = new RpcCaller(defaultRpc)
    this.eip1559 = new Eip1559GasEstimator({
      ...options,
      fetcher: this.fetcher,
    } as any)
  }

  public async gasPrices(
    payload: GetGasPriceInput = {},
  ): Promise<EstimatedGasPrice> {
    const { fallbackGasPrices } = payload
    try {
      return await this.eip1559.estimateFees(fallbackGasPrices?.estimated)
    } catch (error) {
      throw new Error(error as any)
    }
  }

  public async getTxGasParams(
    payload: GetTxGasParamsInput = {},
  ): Promise<GetTxGasParamsRes> {
    const { fallbackGasPrices, bumpPercent = 0 } = payload
    try {
      const eipParams = await this.eip1559.estimateFees(
        fallbackGasPrices?.estimated,
      )
      return {
        maxFeePerGas: toHex(
          formatUnits(
            BigInt(bumpOnPercent(eipParams.maxFeePerGas, bumpPercent)),
            9,
          ),
        ),
        maxPriorityFeePerGas: toHex(
          formatUnits(
            BigInt(bumpOnPercent(eipParams.maxPriorityFeePerGas, bumpPercent)),
            9,
          ),
        ),
      }
    } catch (error) {
      throw new Error(error as any)
    }
  }
}
