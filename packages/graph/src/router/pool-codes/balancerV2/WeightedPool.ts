import { ChainId } from '../../../chain/index.js'
import type { WeightedRPool } from '../../../tines'
import { LIQUIDITY_PROVIDERS_BY_CHAIN } from '../../liquidity-providers/index.js'
import { BalancerV2PoolCode } from './BalancerV2Pool'

export class BalancerV2WeightedPoolCode extends BalancerV2PoolCode<WeightedRPool> {
  constructor(pool: WeightedRPool) {
    super(
      pool,
      LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.BERACHAIN].BerachainSwapWeighted,
    )
  }
}
