import { ChainId } from '../../../chain/index.js'
import type { BalV2FXRPool } from '../../../tines/balv2/fx-pool/BalV2FXRPool'
import { LIQUIDITY_PROVIDERS_BY_CHAIN } from '../../liquidity-providers/index.js'
import { BalancerV2PoolCode } from './BalancerV2Pool'

export class BalV2FxPoolPoolCode extends BalancerV2PoolCode<BalV2FXRPool> {
  constructor(pool: BalV2FXRPool) {
    super(pool, LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.BERACHAIN].BurrBearFx)
  }
}
