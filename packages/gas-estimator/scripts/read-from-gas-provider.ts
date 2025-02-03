import { GasEstimatorProvider } from '../src/provider'
import type { GasProviderOptions } from '../src/types/provider'

const options: GasProviderOptions = {
  chainId: 80084,
  percentile: 5,
  blocksCount: 10,
  defaultRpc: '',
  blockTime: 10,
  shouldCache: false,
  timeout: 10000000,
}
const oracle = new GasEstimatorProvider(options)

oracle.eip1559.estimateFees().then((gasPrices) => console.log(gasPrices))
