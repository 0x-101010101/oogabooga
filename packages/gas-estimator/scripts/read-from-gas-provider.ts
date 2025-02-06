import { logger } from '@oogabooga/core/logger'
import { ChainId } from 'sushi'
import { Eip1559GasEstimator } from '../src/gasEstimators/eip1559GasEstimator'
import type { GasEstimatorOptions } from '../src/types/eip1559'

logger.init('test-gas-logger', 'N/A', '', '')

const options: GasEstimatorOptions = {
  chainId: ChainId.BERACHAIN_BARTIO,
}

Eip1559GasEstimator.estimateFees(options).then((gasPrices) =>
  console.log(gasPrices),
)
