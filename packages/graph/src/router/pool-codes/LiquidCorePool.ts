import { ChainId } from '../../chain/index.js'
import type {
  LiquidCoreRPool,
  MultiRoute,
  RouteLeg,
} from '../../tines/index.js'
import { HEXer } from '../HEXer.js'
import { LIQUIDITY_PROVIDERS_BY_CHAIN } from '../liquidity-providers/index.js'
import { PoolCode } from './PoolCode.js'

// LiquidCore is only available on HYPER_EVM chain
type LiquidCoreChainId = typeof ChainId.HYPER_EVM

export class LiquidCorePoolCode extends PoolCode<
  LiquidCoreRPool,
  LiquidCoreChainId
> {
  constructor(pool: LiquidCoreRPool) {
    super(
      pool,
      LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.HYPER_EVM].LiquidCore,
      `${LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.HYPER_EVM].LiquidCore} ${(pool?.fee || 0) * 100}%`,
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
    leg: RouteLeg,
    _route: MultiRoute,
    _to: string,
  ): string {
    // swap(address tokenIn, address tokenOut, uint256 amountIn, uint256 minAmountOut)
    const amountIn = BigInt(Math.floor(leg.assumedAmountIn))
    const minAmountOut = BigInt(Math.floor(leg.assumedAmountOut))

    const code = new HEXer()
      .uint8(45) // LiquidCore pool type
      .address(this.pool.address)
      .address(leg.tokenFrom.address)
      .address(leg.tokenTo.address)
      .uint256(amountIn)
      .uint256(minAmountOut)
      .toString()

    return code
  }

  override getSwapCodeForRouteProcessor4(
    leg: RouteLeg,
    _route: MultiRoute,
    _to: string,
  ): string {
    // swap(address tokenIn, address tokenOut, uint256 amountIn, uint256 minAmountOut, uint24 fee)
    const amountIn = BigInt(Math.floor(leg.assumedAmountIn))
    const minAmountOut = BigInt(Math.floor(leg.assumedAmountOut))

    const code = new HEXer()
      .uint8(45) // LiquidCore pool type
      .address(this.pool.address)
      .address(leg.tokenFrom.address)
      .address(leg.tokenTo.address)
      .uint256(amountIn)
      .uint256(minAmountOut)
      .uint24(Math.round(leg.poolFee * 1_000_000)) // fee in basis points
      .toString()

    return code
  }
}
