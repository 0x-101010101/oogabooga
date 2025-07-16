import { getAddress, isAddressEqual } from 'viem'
import { ChainId } from '../../chain/index.js'
import type { MultiRoute, RouteLeg } from '../../tines'
import type { CurveStableRPool } from '../../tines/curve/CurveStableRPool'
import { HEXer } from '../HEXer'
import { LIQUIDITY_PROVIDERS_BY_CHAIN } from '../liquidity-providers/LiquidityProvider.js'
import { PoolCode } from './PoolCode'

// Curve StableSwap pools - available on multiple chains
type CurveStableChainId = typeof ChainId.HYPER_EVM

export class CurveStablePoolCode extends PoolCode<
  CurveStableRPool,
  CurveStableChainId
> {
  constructor(pool: CurveStableRPool) {
    super(
      pool,
      LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.HYPER_EVM].Curve,
      `${LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.HYPER_EVM].Curve} StableSwap ${pool.fee}`,
    )
  }

  override getStartPoint(): string {
    return PoolCode.RouteProcessorAddress
  }

  // No longer used
  getSwapCodeForRouteProcessor(
    _leg: RouteLeg,
    _route: MultiRoute,
    _to: string,
  ): string {
    throw new Error('Unimplemented')
  }

  override getSwapCodeForRouteProcessor2(
    _leg: RouteLeg,
    _route: MultiRoute,
    _to: string,
  ): string {
    throw new Error('Curve is not supported by RP2')
  }

  override getSwapCodeForRouteProcessor4(
    leg: RouteLeg,
    _route: MultiRoute,
    to: string,
  ): string {
    const [fromIndex, toIndex] = isAddressEqual(
      getAddress(this.pool.token0.address),
      getAddress(leg.tokenFrom.address),
    )
      ? [this.pool.index0, this.pool.index1]
      : [this.pool.index1, this.pool.index0]

    return new HEXer()
      .uint8(31)
      .address(this.pool.address)
      .address(to)

      .int128(BigInt(fromIndex))
      .int128(BigInt(toIndex))
      .toString()
  }
}
