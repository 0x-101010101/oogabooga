import {
  type Address,
  bytesToHex,
  encodeAbiParameters,
  encodePacked,
  type Hex,
} from 'viem'
import { ChainId } from '../../chain/index.js'
import { OB_ROUTER_ADDRESS } from '../../config/ob-router.js'
import { WNATIVE_ADDRESS } from '../../currency/token-addresses.js'
import type { BrownFiV2RPool, MultiRoute, RouteLeg } from '../../tines/index.js'
import { SplitByteStream } from '../ByteStreamSplitter.js'
import { LIQUIDITY_PROVIDERS_BY_CHAIN } from '../liquidity-providers/index.js'
import { PoolCode } from './PoolCode.js'

// BrownFi is only available on BERACHAIN and HYPER_EVM chains
type BrownFiV2ChainId = typeof ChainId.BERACHAIN | typeof ChainId.HYPER_EVM

export class BrownFiV2PoolCode extends PoolCode<
  BrownFiV2RPool,
  BrownFiV2ChainId
> {
  constructor(pool: BrownFiV2RPool) {
    super(
      pool,
      LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.BERACHAIN].BrownFiV2,
      `${LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.BERACHAIN].BrownFiV2} ${(pool?.fee || 0) * 100}%`,
    )
  }

  override getStartPoint(): string {
    return PoolCode.RouteProcessorAddress
  }

  encodeRoute(
    poolType: number,
    router: Address,
    isWETH: boolean,
    direction: boolean,
    tokenOut: Address,
    to: Address,
    updateFeeData: Hex,
  ): Hex {
    const [chunks, originalLength] = SplitByteStream.splitBytes(updateFeeData)

    const hexedChunks: Hex[] = []
    for (const chunk of chunks) {
      hexedChunks.push(bytesToHex(chunk))
    }

    const encodedChunks = encodeAbiParameters(
      [{ type: 'bytes32[]' }],
      [hexedChunks],
    )

    const encoded = encodePacked(
      [
        'uint8',
        'address',
        'address',
        'address',
        'bool',
        'bool',
        'uint256',
        'bytes',
      ],
      [
        poolType,
        router,
        tokenOut,
        to,
        isWETH,
        direction,
        BigInt(originalLength),
        encodedChunks,
      ],
    )
    return encoded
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
    //in case of WETH transfer, direction is true when the token0 is WETH, otherwise false
    const direction =
      this.pool.isWETH &&
      _route.fromToken.address === WNATIVE_ADDRESS[this.pool.chainId]
    return this.encodeRoute(
      34,
      this.pool.router,
      this.pool.isWETH,
      direction,
      _route.toToken.address as Address,
      OB_ROUTER_ADDRESS[this.pool.chainId],
      this.pool.updateFeeData,
    )
  }
}
