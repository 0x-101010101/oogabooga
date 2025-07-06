import {
  type Address,
  bytesToHex,
  encodeAbiParameters,
  encodePacked,
  type Hex,
} from 'viem'
import { ChainId } from '../../chain/index.js'
import type { MultiRoute, RouteLeg } from '../../tines/index.js'
import type { NablaRPool } from '../../tines/nabla/NablaRPool.js'
import { SplitByteStream } from '../ByteStreamSplitter.js'
import { LIQUIDITY_PROVIDERS_BY_CHAIN } from '../liquidity-providers/index.js'
import { PoolCode } from './PoolCode.js'

// Nabla is only available on BERACHAIN chains
type NablaChainId = typeof ChainId.BERACHAIN | typeof ChainId.BERACHAIN_BEPOLIA

export class NablaPoolCode extends PoolCode<NablaRPool, NablaChainId> {
  constructor(pool: NablaRPool) {
    super(
      pool,
      LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.BERACHAIN].Nabla,
      `${LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.BERACHAIN].Nabla} ${(pool?.fee || 0) * 100}%`,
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
    const input =
      '0x000000000000000000000000000000000000000000000000000000000000002000000000000000000000000000000000000000000000000000000000000000010000000000000000000000000000000000000000000000000000000000000020000000000000000000000000000000000000000000000000000000000000006000000000000000000000000000000000000000000000170f8b544bdf7a450000000000000000000000000000000000000000000000000000000001975aa739e7000000000000000000000000000000000000000000000000000000000000000642544355534400000000000000000000000000000000000000000000000000007cc578723dd50c10dda882f293e9857535242fcbbd3a228c084faa3c8894d7f870d467ab95b049da6a413b9152524d0ec3b9b74acec7d1d030231194027733281c' satisfies Hex
    const [chunks, originalLength] = SplitByteStream.splitBytes(input)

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
