import type { ChainId } from '../../chain/constants.js'
import type {
  MultiRoute,
  RouteLeg,
  UniV3DirectionalFeesPool,
  UniV3Pool,
} from '../../tines/index.js'
import { HEXer } from '../HEXer.js'
import type { ChainLiquidityProviders } from '../liquidity-providers/index.js'
import { PoolCode } from './PoolCode.js'

export class UniV3PoolCode extends PoolCode<
  UniV3Pool,
  Exclude<ChainId, typeof ChainId.BERACHAIN_BEPOLIA>
> {
  constructor(
    pool: UniV3Pool,
    liquidityProvider: ChainLiquidityProviders<
      Exclude<ChainId, typeof ChainId.BERACHAIN_BEPOLIA>
    >,
  ) {
    super(
      pool,
      liquidityProvider,
      `${liquidityProvider} ${(pool?.fee || 0) * 100}%`,
    )
  }

  override getStartPoint(): string {
    return PoolCode.RouteProcessorAddress
  }

  // eslint-disable-next-line unused-imports/no-unused-vars, no-unused-vars, @typescript-eslint/no-unused-vars
  getSwapCodeForRouteProcessor(): string {
    return 'unsupported'
  }

  override getSwapCodeForRouteProcessor2(
    leg: RouteLeg,
    _route: MultiRoute,
    to: string,
  ): string {
    const code = new HEXer()
      .uint8(1) // uniV3 pool
      .address(this.pool.address)
      .bool(leg.tokenFrom.address === this.pool.token0.address)
      .address(to)
      .uint8(
        this.liquidityProvider === 'UpHeavalV3' ||
          this.liquidityProvider === 'PancakeSwapV3'
          ? 1
          : 0,
      )
      .toString()
    return code
  }
}

export class UniV3DirectionalFeesPoolCode extends PoolCode<
  UniV3DirectionalFeesPool,
  Exclude<ChainId, typeof ChainId.BERACHAIN_BEPOLIA>
> {
  constructor(
    pool: UniV3DirectionalFeesPool,
    liquidityProvider: ChainLiquidityProviders<
      Exclude<ChainId, typeof ChainId.BERACHAIN_BEPOLIA>
    >,
  ) {
    super(
      pool,
      liquidityProvider,
      `${liquidityProvider} ${(pool?.buyFee || 0) * 100} | ${(pool?.sellFee || 0) * 100}%`,
    )
  }

  override getStartPoint(): string {
    return PoolCode.RouteProcessorAddress
  }

  // eslint-disable-next-line unused-imports/no-unused-vars, no-unused-vars, @typescript-eslint/no-unused-vars
  getSwapCodeForRouteProcessor(): string {
    return 'unsupported'
  }

  override getSwapCodeForRouteProcessor2(
    leg: RouteLeg,
    _route: MultiRoute,
    to: string,
  ): string {
    const code = new HEXer()
      .uint8(1) // uniV3 pool
      .address(this.pool.address)
      .bool(leg.tokenFrom.address === this.pool.token0.address)
      .address(to)
      .uint8(
        this.liquidityProvider === 'UpHeavalV3' ||
          this.liquidityProvider === 'PancakeSwapV3'
          ? 1
          : 0,
      )
      .toString()
    return code
  }
}
