import { type Address, zeroAddress } from 'viem'
import { describe, expect, it } from 'vitest'
import { WeBeraRPool } from '../../src/tines/webera/WeBeraRPool.js'
import { testPoolSerializationRoundTrip } from './serialization-test-helpers.js'

const tokenBase = (name: string, address: Address = zeroAddress) => ({
  address: address,
  decimals: 18,
  chainId: 80094,
  tokenId: `${80094}_${address}`,
  name: name,
  symbol: name,
})

describe('WeBeraRPool Serialization', () => {
  it('should serialize and deserialize correctly', () => {
    const token0 = tokenBase(
      'Token0',
      '0x1111111111111111111111111111111111111111' as Address,
    )
    const token1 = tokenBase(
      'Token1',
      '0x2222222222222222222222222222222222222222' as Address,
    )

    const pool = new WeBeraRPool({
      token0,
      token1,
      reserve0: 1000000000000000000n,
      reserve1: 950000000000000000n,
    })

    const result = testPoolSerializationRoundTrip(pool, WeBeraRPool)

    expect(result.success).toBe(true)
    if (!result.success) {
      console.error('Serialization errors:', result.errors)
    }
    expect(result.errors).toHaveLength(0)
  })
})
