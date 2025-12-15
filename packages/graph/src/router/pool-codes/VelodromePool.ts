import type { Address } from 'viem'
import {
  ConstantProductRPool,
  type MultiRoute,
  type RouteLeg,
  type RToken,
  StablePairRPool,
} from '../../tines'
import { HEXer } from '../HEXer'
import type { ChainLiquidityProviders } from '../liquidity-providers'
import { PoolCode } from './PoolCode.js'

export class VelodromePoolCode extends PoolCode<
  StablePairRPool | ConstantProductRPool
> {
  constructor(
    pool: StablePairRPool | ConstantProductRPool,
    provider: ChainLiquidityProviders,
  ) {
    super(pool, provider, provider)
  }

  override getStartPoint(): string {
    return PoolCode.RouteProcessorAddress
  }

  getSwapCodeForRouteProcessor(): string {
    throw new Error('unsupported')
  }

  override getSwapCodeForRouteProcessor2(
    leg: RouteLeg,
    _route: MultiRoute,
    to: string,
  ): string {
    const code = new HEXer()
      .uint8(30)
      .address(this.pool.address)
      .bool(leg.tokenFrom.address === this.pool.token0.address)
      .address(to)
      .toString()
    return code
  }

  static from(state: {
    address: Address
    token0: RToken
    token1: RToken
    fee: number
    reserve0: bigint
    reserve1: bigint
    isStable: boolean
    liquidityProvider: ChainLiquidityProviders
    buyGasCost: number
    sellGasCost: number
  }) {
    if (state.isStable) {
      return new VelodromePoolCode(
        new StablePairRPool(
          state.address,
          state.token0,
          state.token1,
          state.fee,
          state.reserve0,
          state.reserve1,
          state.buyGasCost,
          state.sellGasCost,
        ),
        state.liquidityProvider,
      )
    }

    return new VelodromePoolCode(
      new ConstantProductRPool({
        address: state.address,
        token0: state.token0,
        token1: state.token1,
        fee: state.fee,
        reserve0: state.reserve0,
        reserve1: state.reserve1,
        swapGasCostBuy: state.buyGasCost,
        swapGasCostSell: state.sellGasCost,
      }),
      state.liquidityProvider,
    )
  }
}
