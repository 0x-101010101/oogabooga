import { ChainId } from '../../chain/index.js'
import type { HyperBeatUSDTVaultRPool, MultiRoute, RouteLeg } from '../../tines'
import { HEXer } from '../HEXer'
import { LIQUIDITY_PROVIDERS_BY_CHAIN } from '../liquidity-providers'
import { PoolCode } from './PoolCode.js'

type HyperBeatStableChainId = typeof ChainId.HYPER_EVM

export class HyperBeatStablePoolCode extends PoolCode<
  HyperBeatUSDTVaultRPool,
  HyperBeatStableChainId
> {
  constructor(pool: HyperBeatUSDTVaultRPool) {
    super(
      pool,
      LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.HYPER_EVM].HyperBeatStable,
      LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.HYPER_EVM].HyperBeatStable,
    )
  }

  override getStartPoint(): string {
    return PoolCode.RouteProcessorAddress
  }

  getSwapCodeForRouteProcessor(): string {
    throw new Error('unsupported')
  }

  override getSwapCodeForRouteProcessor2(
    _leg: RouteLeg,
    _route: MultiRoute,
    to: string,
  ): string {
    const code = new HEXer()
      .uint8(37)
      .address(this.pool.address)
      .address(to)
      .toString()
    return code
  }

  override getSwapCodeForRouteProcessor4(
    leg: RouteLeg,
    _route: MultiRoute,
    _to: string,
  ): string {
    const isSell = leg.tokenFrom.address !== this.pool.token1.address ? 0 : 1
    const router =
      isSell && this.pool.supportsRedeem
        ? this.pool.redemptionVault
        : this.pool.vault

    const code = new HEXer()
      .uint8(37)
      .address(leg.tokenTo.address)
      .address(router)
      .uint8(isSell)
      .toString()
    return code
  }
}
