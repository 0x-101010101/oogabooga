import { ChainId, GAS_FEE_TIERS } from '../src/config/constants'
import { Eip1559GasEstimator } from '../src/gasEstimators/eip1559GasEstimator'
import type { GasEstimatorOptions } from '../src/types/eip1559'

const options: GasEstimatorOptions = {
  chainId: ChainId.BERACHAIN,
  speed: GAS_FEE_TIERS.SLOW,
}

Eip1559GasEstimator.estimateFees(options).then((gasPrices) =>
  console.log(gasPrices),
)
