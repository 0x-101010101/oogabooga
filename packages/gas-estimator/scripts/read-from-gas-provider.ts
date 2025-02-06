import { ChainId } from '../src/config/constants'
import { Eip1559GasEstimator } from '../src/gasEstimators/eip1559GasEstimator'
import type { GasEstimatorOptions } from '../src/types/eip1559'

const options: GasEstimatorOptions = {
  chainId: ChainId.BERACHAIN_BARTIO,
}

Eip1559GasEstimator.estimateFees(options).then((gasPrices) =>
  console.log(gasPrices),
)
