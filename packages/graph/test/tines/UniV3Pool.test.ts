import type { Address } from 'viem'
import { zeroAddress } from 'viem'
import { describe, expect, it } from 'vitest'
import { UniV3Pool } from '../../src/tines/UniV3Pool.js'
import { testPoolSerializationRoundTrip } from './serialization-test-helpers.js'

const tokenBase = (name: string, address: Address = zeroAddress) => ({
  address: address,
  decimals: 18,
  chainId: 80094,
  tokenId: `${80094}_${address}`,
  name: name,
  symbol: name,
})

describe('UniV3Pool Serialization', () => {
  it('should serialize and deserialize UniV3Pool correctly', () => {
    const token0 = tokenBase(
      'Token0',
      '0x1111111111111111111111111111111111111111' as Address,
    )
    const token1 = tokenBase(
      'Token1',
      '0x2222222222222222222222222222222222222222' as Address,
    )

    const pool = new UniV3Pool({
      address: '0x3333333333333333333333333333333333333333',
      token0,
      token1,
      fee: 0.003,
      reserve0: 1000000000000000000n,
      reserve1: 2000000000000000000n,
      nearestTick: 0,
      liquidity: 1000000000000000000n,
      sqrtPriceX96: 79228162514264337593543950336n, // sqrt(1) * 2^96
      ticks: [
        { index: -887272, DLiquidity: 0n },
        { index: 0, DLiquidity: 1000000000000000000n },
        { index: 887272, DLiquidity: 0n },
      ],
      swapGasCostBuy: 100000,
      swapGasCostSell: 100000,
      stepGasCost: 31000,
      tick: 0,
    })

    const result = testPoolSerializationRoundTrip(pool, UniV3Pool)

    expect(result.success).toBe(true)
    if (!result.success) {
      console.error('Serialization errors:', result.errors)
    }
    expect(result.errors).toHaveLength(0)
  })

  it('should serialize and deserialize UniV3Pool with empty ticks array', () => {
    const token0 = tokenBase(
      'Token0',
      '0x4444444444444444444444444444444444444444' as Address,
    )
    const token1 = tokenBase(
      'Token1',
      '0x5555555555555555555555555555555555555555' as Address,
    )

    const pool = new UniV3Pool({
      address: '0x4444444444444444444444444444444444444444',
      token0,
      token1,
      fee: 0.001,
      reserve0: 500000000000000000n,
      reserve1: 1000000000000000000n,
      nearestTick: 100,
      liquidity: 500000000000000000n,
      sqrtPriceX96: 79228162514264337593543950336n,
      ticks: [],
      swapGasCostBuy: 50000,
      swapGasCostSell: 50000,
      stepGasCost: 20000,
      tick: 0,
    })

    const result = testPoolSerializationRoundTrip(pool, UniV3Pool)

    expect(result.success).toBe(true)
    if (!result.success) {
      console.error('Serialization errors:', result.errors)
    }
    expect(result.errors).toHaveLength(0)
  })

  it('should serialize and deserialize UniV3Pool with many ticks', () => {
    const token0 = tokenBase(
      'Token0',
      '0x5555555555555555555555555555555555555555' as Address,
    )
    const token1 = tokenBase(
      'Token1',
      '0x6666666666666666666666666666666666666666' as Address,
    )

    // Create a pool with many ticks
    const ticks = []
    for (let i = -100; i <= 100; i++) {
      ticks.push({
        index: i * 100,
        DLiquidity: BigInt(i * 1000000000000000000),
      })
    }

    const pool = new UniV3Pool({
      address: '0x7777777777777777777777777777777777777777',
      token0,
      token1,
      fee: 0.005,
      reserve0: 10000000000000000000n,
      reserve1: 20000000000000000000n,
      nearestTick: 0,
      liquidity: 10000000000000000000n,
      sqrtPriceX96: 79228162514264337593543950336n,
      ticks,
      swapGasCostBuy: 200000,
      swapGasCostSell: 200000,
      stepGasCost: 50000,
      tick: 0,
    })

    const result = testPoolSerializationRoundTrip(pool, UniV3Pool)

    expect(result.success).toBe(true)
    if (!result.success) {
      console.error('Serialization errors:', result.errors)
    }
    expect(result.errors).toHaveLength(0)
  })

  it('should serialize and deserialize UniV3Pool with negative DLiquidity ticks', () => {
    const token0 = tokenBase(
      'Token0',
      '0x8888888888888888888888888888888888888888' as Address,
    )
    const token1 = tokenBase(
      'Token1',
      '0x9999999999999999999999999999999999999999' as Address,
    )

    const pool = new UniV3Pool({
      address: '0xAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA',
      token0,
      token1,
      fee: 0.003,
      reserve0: 1000000000000000000n,
      reserve1: 2000000000000000000n,
      nearestTick: 0,
      liquidity: 1000000000000000000n,
      sqrtPriceX96: 79228162514264337593543950336n,
      ticks: [
        { index: -1000, DLiquidity: -500000000000000000n },
        { index: -500, DLiquidity: -200000000000000000n },
        { index: 0, DLiquidity: 1000000000000000000n },
        { index: 500, DLiquidity: -200000000000000000n },
        { index: 1000, DLiquidity: -500000000000000000n },
      ],
      swapGasCostBuy: 100000,
      swapGasCostSell: 100000,
      stepGasCost: 31000,
      tick: 0,
    })

    const result = testPoolSerializationRoundTrip(pool, UniV3Pool)

    console.log(result)
    expect(result.success).toBe(true)
    if (!result.success) {
      console.error('Serialization errors:', result.errors)
    }
    expect(result.errors).toHaveLength(0)
  })

  // it('should serialize and deserialize UniV3DirectionalFeesPool correctly', () => {
  //   const token0 = tokenBase(
  //     'Token0',
  //     '0x1111111111111111111111111111111111111111' as Address,
  //   )
  //   const token1 = tokenBase(
  //     'Token1',
  //     '0x2222222222222222222222222222222222222222' as Address,
  //   )

  //   const pool = new UniV3DirectionalFeesPool({
  //     address: '0x3333333333333333333333333333333333333333',
  //     token0,
  //     token1,
  //     buyFee: 0.003,
  //     sellFee: 0.005,
  //     reserve0: 1000000000000000000n,
  //     reserve1: 2000000000000000000n,
  //     nearestTick: 0,
  //     liquidity: 1000000000000000000n,
  //     sqrtPriceX96: 79228162514264337593543950336n,
  //     ticks: [
  //       { index: -887272, DLiquidity: 0n },
  //       { index: 0, DLiquidity: 1000000000000000000n },
  //       { index: 887272, DLiquidity: 0n },
  //     ],
  //     swapGasCostBuy: 100000,
  //     swapGasCostSell: 100000,
  //   })

  //   const result = testPoolSerializationRoundTrip(
  //     pool,
  //     UniV3DirectionalFeesPool,
  //   )
  //   console.log(result)
  //   expect(result.success).toBe(true)
  //   if (!result.success) {
  //     console.error('Serialization errors:', result.errors)
  //   }
  //   expect(result.errors).toHaveLength(0)
  // })
})
