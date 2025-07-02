import { ChainId } from '../../chain/index.js'
import type {
  BridgeUnlimited,
  MultiRoute,
  RouteLeg,
} from '../../tines/index.js'
import { HEXer } from '../HEXer.js'
import { LIQUIDITY_PROVIDERS_BY_CHAIN } from '../liquidity-providers/index.js'
import { PoolCode } from './PoolCode.js'

// NativeWrap is only available on BERACHAIN chains
type NativeWrapChainId =
  | typeof ChainId.BERACHAIN
  | typeof ChainId.BERACHAIN_BEPOLIA

export class NativeWrapBridgePoolCode extends PoolCode<
  BridgeUnlimited,
  NativeWrapChainId
> {
  constructor(pool: BridgeUnlimited) {
    super(
      pool,
      LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.BERACHAIN].NativeWrap,
      'Wrap',
    )
  }

  override getStartPoint(): string {
    return PoolCode.RouteProcessorAddress
  }

  getSwapCodeForRouteProcessor(leg: RouteLeg): string {
    if (leg.tokenFrom.tokenId === this.pool.token0.tokenId) {
      // wrap - deposit. not used normally
      const code = new HEXer()
        .uint8(5)
        .address(this.pool.address)
        .uint8(0)
        .toString() // wrapAndDistributeERC20Amounts;
      return code
    } else {
      // unwrap - withdraw
      const code = new HEXer().uint8(6).address(this.pool.address).toString() // unwrapNative(address receiver, unwrap token)
      return code
    }
  }

  override getSwapCodeForRouteProcessor2(
    leg: RouteLeg,
    _route: MultiRoute,
    to: string,
  ): string {
    if (leg.tokenFrom.tokenId === this.pool.token0.tokenId) {
      // wrap - deposit
      const code = new HEXer()
        .uint8(2) // wrapNative pool type
        .uint8(1) // wrap action
        .address(to)
        .address(this.pool.address) // wrap token
        .toString()
      return code
    } else {
      // unwrap - withdraw
      const code = new HEXer()
        .uint8(2) // wrapNative pool type
        .uint8(0) // unwrap action
        //.address(this.pool.address) - don't need because processToken knows the token
        .address(to)
        .toString()
      return code
    }
  }
}
