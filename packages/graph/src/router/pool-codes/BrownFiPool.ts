import invariant from 'tiny-invariant'
import {
  type Address,
  bytesToHex,
  encodeAbiParameters,
  encodePacked,
  type Hex,
} from 'viem'
import { ChainId } from '../../chain/index.js'
import { OB_ROUTER_ADDRESS } from '../../config/ob-router.js'
import type { BrownFiRPool, MultiRoute, RouteLeg } from '../../tines/index.js'
import { SplitByteStream } from '../ByteStreamSplitter.js'
import { LIQUIDITY_PROVIDERS_BY_CHAIN } from '../liquidity-providers/index.js'
import { PoolCode } from './PoolCode.js'

// BrownFi is only available on BERACHAIN chains
type BrownFiChainId =
  | typeof ChainId.BERACHAIN
  | typeof ChainId.BERACHAIN_BEPOLIA

export class BrownFiPoolCode extends PoolCode<BrownFiRPool, BrownFiChainId> {
  constructor(pool: BrownFiRPool) {
    super(
      pool,
      LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.BERACHAIN].BrownFi,
      `${LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.BERACHAIN].BrownFi} ${(pool?.fee || 0) * 100}%`,
    )
  }

  override getStartPoint(): string {
    return PoolCode.RouteProcessorAddress
  }

  encodeRoute(
    poolType: number,
    factory: Address,
    tokenOut: Address,
    to: Address,
    originalLength: bigint,
    chunksEncoded: Hex,
  ): Hex {
    const encoded = encodePacked(
      ['uint8', 'address', 'address', 'address', 'uint256', 'bytes'],
      [poolType, factory, tokenOut, to, originalLength, chunksEncoded],
    )
    return encoded
  }

  getSwapCodeForRouteProcessor(
    _leg: RouteLeg,
    _route: MultiRoute,
    _to: string,
  ): string {
    const input = this.pool.updateFeeData[0]!
    const [chunks, originalLength] = SplitByteStream.splitBytes(input)

    const hexedChunks: Hex[] = []
    for (const chunk of chunks) {
      hexedChunks.push(bytesToHex(chunk))
    }

    const encoded = encodeAbiParameters([{ type: 'bytes32[]' }], [hexedChunks])
    const code = this.encodeRoute(
      25,
      this.pool.router,
      this.pool.token1.address as Address,
      OB_ROUTER_ADDRESS[this.pool.chainId],
      BigInt(originalLength),
      encoded,
    )
    invariant(
      code.length === 62 * 2,
      'getSwapCodeForRouteProcessor unexpected code length',
    )
    return code
  }

  override getSwapCodeForRouteProcessor2(
    _leg: RouteLeg,
    _route: MultiRoute,
    _to: string,
  ): string {
    const input = this.pool.updateFeeData[0]!
    const [chunks, originalLength] = SplitByteStream.splitBytes(input)

    const hexedChunks: Hex[] = []
    for (const chunk of chunks) {
      hexedChunks.push(bytesToHex(chunk))
    }

    const encoded = encodeAbiParameters([{ type: 'bytes32[]' }], [hexedChunks])
    return this.encodeRoute(
      25,
      this.pool.router,
      this.pool.token1.address as Address,
      OB_ROUTER_ADDRESS[this.pool.chainId],
      BigInt(originalLength),
      encoded,
    )
  }

  override getSwapCodeForRouteProcessor4(
    _leg: RouteLeg,
    _route: MultiRoute,
    _to: string,
  ): string {
    const input = this.pool.updateFeeData[0]!
    const [chunks, originalLength] = SplitByteStream.splitBytes(input)

    const hexedChunks: Hex[] = []
    for (const chunk of chunks) {
      hexedChunks.push(bytesToHex(chunk))
    }

    const encoded = encodeAbiParameters([{ type: 'bytes32[]' }], [hexedChunks])
    return this.encodeRoute(
      25,
      this.pool.router,
      _leg.tokenTo.address as Address,
      _to as Address,
      BigInt(originalLength),
      encoded,
    )
  }
}
