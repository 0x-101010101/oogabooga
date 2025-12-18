import { type Address, zeroAddress } from 'viem'
import { describe, expect, it } from 'vitest'
import { IzumiPool } from '../../src/tines/IzumiPool.js'
import { testPoolSerializationRoundTrip } from './serialization-test-helpers.js'

const tokenBase = (name: string, address: Address = zeroAddress) => ({
  address: address,
  decimals: 18,
  chainId: 80094,
  tokenId: `${80094}_${address}`,
  name: name,
  symbol: name,
})

describe('IzumiPool Serialization', () => {
  it('should serialize and deserialize correctly', () => {
    const token0 = tokenBase(
      'Token0',
      '0x1111111111111111111111111111111111111111' as Address,
    )
    const token1 = tokenBase(
      'Token1',
      '0x2222222222222222222222222222222222222222' as Address,
    )

    const pool = new IzumiPool({
      address: '0x3333333333333333333333333333333333333333',
      token0,
      token1,
      fee: 0.003,
      reserve0: 1000000000000000000n,
      reserve1: 2000000000000000000n,
      nearestPoint: 0,
      liquidity: 1000000000000000000n,
      liquidityX: 500000000000000000n,
      sqrtPriceX96: 79228162514264337593543950336n,
      pointDelta: 60,
      points: [
        { index: -800000, DLiquidity: 0n },
        { index: 0, DLiquidity: 1000000000000000000n },
        { index: 800000, DLiquidity: 0n },
      ],
      limitOrdersX: [],
      limitOrdersY: [],
    })

    const result = testPoolSerializationRoundTrip(pool, IzumiPool)

    expect(result.success).toBe(true)
    if (!result.success) {
      console.error('Serialization errors:', result.errors)
    }
    expect(result.errors).toHaveLength(0)
  })
})
