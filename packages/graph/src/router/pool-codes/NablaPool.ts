import {
  type Address,
  type Hex,
  bytesToHex,
  encodeAbiParameters,
  encodePacked,
} from 'viem'
import type { MultiRoute, RouteLeg } from '../../tines/index.js'
import type { NablaRPool } from '../../tines/nabla/NablaRPool.js'
import { SplitByteStream } from '../ByteStreamSplitter.js'
import type { LiquidityProviders } from '../liquidity-providers/index.js'
import { PoolCode } from './PoolCode.js'

export class NablaPoolCode extends PoolCode<NablaRPool> {
  constructor(pool: NablaRPool, liquidityProvider: LiquidityProviders) {
    super(
      pool,
      liquidityProvider,
      `${liquidityProvider} ${(pool?.fee || 0) * 100}%`,
    )
  }

  override getStartPoint(): string {
    return PoolCode.RouteProcessorAddress
  }

  getSwapCodeForRouteProcessor(): string {
    return 'unsupported'
  }

  override getSwapCodeForRouteProcessor2(
    _leg: RouteLeg,
    _route: MultiRoute,
    to: string,
  ): string {
    const input = this.pool.getPriceData()
    const [chunks, originalLength] = SplitByteStream.splitBytes(input[0])

    const hexedChunks: Hex[] = []
    for (const chunk of chunks) {
      hexedChunks.push(bytesToHex(chunk))
    }

    const chunksEncoded = encodeAbiParameters(
      [{ type: 'bytes32[]' }],
      [hexedChunks],
    )

    return encodePacked(
      ['uint8', 'address', 'address', 'address', 'address', 'uint256', 'bytes'],
      [
        26,
        this.pool.core.portal,
        this.pool.core.router,
        _leg.tokenTo.address as Address,
        to as Address,
        BigInt(originalLength),
        chunksEncoded,
      ],
    )
  }
}
