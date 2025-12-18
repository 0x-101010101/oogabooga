import { type Address, zeroAddress } from 'viem'
import { describe, expect, it } from 'vitest'
import { ConstantProductRPool } from '../../src/tines/PrimaryPools.js'
import { testPoolSerializationRoundTrip } from './serialization-test-helpers.js'

const tokenBase = (name: string, address: Address = zeroAddress) => ({
  address: address,
  decimals: 18,
  chainId: 80094,
  tokenId: `${80094}_${address}`,
  name: name,
  symbol: name,
})

describe('ConstantProductRPool Serialization', () => {
  it('should serialize and deserialize correctly', () => {
    const token0 = tokenBase(
      'Token0',
      '0x1111111111111111111111111111111111111111' as Address,
    )
    const token1 = tokenBase(
      'Token1',
      '0x2222222222222222222222222222222222222222' as Address,
    )

    const pool = new ConstantProductRPool({
      address: '0x3333333333333333333333333333333333333333',
      token0,
      token1,
      fee: 0.003,
      reserve0: 1000000000000000000n, // 1 token with 18 decimals
      reserve1: 2000000000000000000n, // 2 tokens with 18 decimals
      swapGasCostBuy: 100000,
      swapGasCostSell: 100000,
    })

    const result = testPoolSerializationRoundTrip(pool, ConstantProductRPool)

    expect(result.success).toBe(true)
    if (!result.success) {
      console.error('Serialization errors:', result.errors)
    }
    expect(result.errors).toHaveLength(0)
  })
})
