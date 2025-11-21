import { getAddress, isAddressEqual } from 'viem'
import type { CurveV2SupportedChainIds } from '../../config/curvev2.js'
import type { MultiRoute, RouteLeg } from '../../tines'
import type { CurveV2RPool } from '../../tines/curve/CurveV2RPool.js'
import { HEXer } from '../HEXer'
import type { ChainLiquidityProviders } from '../liquidity-providers/LiquidityProvider.js'
import { PoolCode } from './PoolCode'

export class CurveV2PoolCode extends PoolCode<
  CurveV2RPool,
  CurveV2SupportedChainIds
> {
  constructor(
    pool: CurveV2RPool,
    liquidityProvider: ChainLiquidityProviders<CurveV2SupportedChainIds>,
  ) {
    super(pool, liquidityProvider, liquidityProvider)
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
    // For TwoCrypto pools, tokens are always at index 0 and 1
    const [fromIndex, toIndex] = isAddressEqual(
      getAddress(this.pool.token0.address),
      getAddress(leg.tokenFrom.address),
    )
      ? [0, 1]
      : [1, 0]

    return new HEXer()
      .uint8(33)
      .address(this.pool.address)
      .address(to)
      .uint256(BigInt(fromIndex))
      .uint256(BigInt(toIndex))
      .toString()
  }
}
