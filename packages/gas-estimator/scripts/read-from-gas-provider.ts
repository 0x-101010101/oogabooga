import { logger } from '@oogabooga/core/logger'
import { Eip1559GasEstimator } from '../src/gasEstimators/eip1559GasEstimator'
import type { GasEstimatorOptions } from '../src/types/eip1559'

logger.init('test-gas-logger', 'N/A', '', '')

const options: GasEstimatorOptions = {
  chainId: 80000 as any,
  feeHistoryOptions: {
    percentile: [1, 20, 100],
    blocksCount: 10,
    minPriority: 0.001,
  },
  rpcUrl: 'https://woodbeard-eth-cartio.berachain.com',
}
const oracle = new Eip1559GasEstimator(options as any)

oracle.estimateFees().then((gasPrices) => console.log(gasPrices))
