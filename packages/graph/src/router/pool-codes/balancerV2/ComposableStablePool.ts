import { ChainId } from '../../../chain/index.js'
import type { ComposableStableRPool } from '../../../tines'
import { LIQUIDITY_PROVIDERS_BY_CHAIN } from '../../liquidity-providers/index.js'
import { BalancerV2PoolCode } from './BalancerV2Pool'

export class BalancerV2ComposableStablePoolCode extends BalancerV2PoolCode<ComposableStableRPool> {
  constructor(pool: ComposableStableRPool) {
    super(
      pool,
      LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.BERACHAIN]
        .BerachainSwapComposableStable,
    )
  }
}
