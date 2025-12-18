import { type Address, zeroAddress } from 'viem'
import { beforeEach, describe, expect, it } from 'vitest'
import {
  ValantisKHypeRPool,
  ValantisPoolType,
  ValantisSTHypeRPool,
} from '../../src/tines'
import { testPoolSerializationRoundTrip } from './serialization-test-helpers.js'

const tokenBase = (name: string, address: Address, decimals: number) => ({
  address: address,
  decimals,
  chainId: 999,
  tokenId: '123',
  name: name,
  symbol: name,
})

const FEE_STEPS_BITWISE = [
  1, 1, 1, 1, 2, 2, 3, 3, 3, 3, 4, 5, 6, 6, 7, 7, 8, 9, 10, 10, 10, 10, 10, 10,
  10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10,
  10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10,
  10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10,
  10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10,
  10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10,
  10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10,
  10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10,
  10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10,
  10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 13, 16, 20, 23, 26, 30, 33,
  37, 40, 43, 47, 50, 53, 57, 60, 64, 67, 70, 74, 77, 80, 84, 87, 91, 94, 97,
  101, 104, 108, 111, 114, 118, 121, 124, 128, 131, 135, 138, 141, 145, 148,
  151, 155, 158, 162, 165, 168, 172, 175, 178, 182, 185, 189, 192, 195, 199,
  202, 206, 209, 212, 216, 219, 222, 226, 229, 233, 236, 239, 243, 246, 249,
  253, 256, 260, 263, 266, 270, 273, 276, 280, 283, 287, 290, 293, 297, 300,
  304, 307, 310, 314, 317, 320, 324, 327, 331, 334, 337, 341, 344, 347, 351,
  354, 358, 361, 364, 368, 371, 374, 378, 381, 385, 388, 391, 395, 398, 402,
  405, 408, 412, 415, 418, 422, 425, 429, 432, 435, 439, 442, 445, 449, 452,
  456, 459, 462, 466, 469, 472, 476, 479, 483, 486, 489, 493, 496,
] as const

const feeStepsBitwise = [
  ...Array(14).fill(6),
  ...Array(54).fill(10),
  ...Array(6).fill(11),
  ...Array(6).fill(12),
  ...Array(5).fill(13),
  ...Array(7).fill(14),
  ...Array(5).fill(15),
  ...Array(5).fill(16),
  ...Array(2).fill(17),
  ...Array(3).fill(18),
  ...Array(2).fill(19),
  20,
  21,
  21,
  21,
  22,
  23,
  24,
  25,
  27,
  30,
  35,
  40,
  47, // 109..121
  ...Array(143).fill(50), // 122..264
  51,
  53,
  56,
  60,
  65,
  70,
  75,
  79,
  83,
  87,
  90,
  93,
  95,
  97,
  98, // 265..279
  99,
  99,
  99,
  99,
  99,
  99,
  99, // 280..286
  ...Array(22).fill(100), // 287..308
]

describe('ValantisRPool STHYpe', () => {
  let pool: ValantisSTHypeRPool

  beforeEach(() => {
    // Approx Block: Bera
    4953450

    pool = new ValantisSTHypeRPool({
      address: zeroAddress,
      token0: tokenBase('t1', '0xfFaa4a3D97fE9107Cef8a3F48c069F577Ff76cC1', 6),
      token1: tokenBase('t2', '0x5555555555555555555555555555555555555555', 18),
      reserve0: 447314014742605162389413n,
      reserve1: 447314014742605162389413n,
      amountToken1LendingPool: 383971796742186704060975n,
      minThresholdToken1: 10000000000000000000000n,
      maxThresholdToken1: 674668323399406364856682n,
      feeStepsBitwise: FEE_STEPS_BITWISE,
      valantisPoolType: ValantisPoolType.stHype,
      // totalStaked: 26549645766895830000000000n,
      // totalClaimed: 108236862929146903603235n,
      // totalSlashing: 0n,
      // totalRewards: 25041092325259100000000n,
      // totalSupply: 26429040850893150875472393n,
    })
  })

  it('should calcOutByIn token0->token1', () => {
    const value = pool.calcOutByIn(1e18, true)
    expect(value.out).toBe(999900009999000000)
  })

  it('should calcOutByIn token1->token0', () => {
    const value = pool.calcOutByIn(1e18, false)
    expect(value.out).toBe(1e18)
  })

  it('should calcInByOut token0->token1', () => {
    const value = pool.calcInByOut(1e18, true)
    expect(value.inp).toBe(1e18)
  })

  it('should calcInByOut token1->token0', () => {
    const value = pool.calcInByOut(1e18, false)
    expect(value.inp).toBe(1000000000000000000)
  })
})

describe('ValantisRPool KHYpe', () => {
  let pool: ValantisKHypeRPool

  beforeEach(() => {
    // Approx Block: Bera
    4953450

    pool = new ValantisKHypeRPool({
      address: zeroAddress,
      token0: tokenBase('t1', '0xfFaa4a3D97fE9107Cef8a3F48c069F577Ff76cC1', 18),
      token1: tokenBase('t2', '0x5555555555555555555555555555555555555555', 18),
      reserve0: 447314014742605162389413n,
      reserve1: 447314014742605162389413n,
      amountToken1LendingPool: 383971796742186704060975n,
      minThresholdToken1: 10000000000000000000000n,
      maxThresholdToken1: 674668323399406364856682n,
      feeStepsBitwise: FEE_STEPS_BITWISE,
      valantisPoolType: ValantisPoolType.kHype,
      totalStaked: 26549645766895830000000000n,
      totalClaimed: 108236862929146903603235n,
      totalSlashing: 0n,
      totalRewards: 25041092325259100000000n,
      totalSupply: 26429040850893150875472393n,
    })
  })

  it('should calcOutByIn token0->token1', () => {
    const value = pool.calcOutByIn(1e18, true)
    expect(value.out).toBe(1001315324503576300)
  })

  it('should calcOutByIn token1->token0', () => {
    const value = pool.calcOutByIn(1e18, false)
    expect(value.out).toBe(998586544647883100)
  })

  it('should calcInByOut token0->token1', () => {
    const value = pool.calcInByOut(1e18, true)
    expect(value.inp).toBe(998686403302347900)
  })

  it('should calcInByOut token1->token0', () => {
    const value = pool.calcInByOut(1e18, false)
    expect(value.inp).toBe(1001415456036026600)
  })

  it('should revert calcInByOut token0->token1', () => {
    pool = new ValantisKHypeRPool({
      address: zeroAddress,
      token0: tokenBase('t1', '0xfFaa4a3D97fE9107Cef8a3F48c069F577Ff76cC1', 18),
      token1: tokenBase('t2', '0x5555555555555555555555555555555555555555', 18),
      reserve0: 129140625565023536873908n,
      reserve1: 2785235511146068n,
      amountToken1LendingPool: 551873579480904442235848n,
      maxThresholdToken1: 628457706063433306862979n,
      minThresholdToken1: 10000000000000000000000n,
      feeStepsBitwise: feeStepsBitwise,
      valantisPoolType: ValantisPoolType.kHype,
      totalStaked: 36642454553250780000000000n,
      totalClaimed: 686392064887723091565055n,

      totalSlashing: 0n,
      totalRewards: 59570560171539300000000n,
      totalSupply: 35924793055502112212709150n,
    })
    expect(() => pool.calcOutByIn(1e18, true)).toThrow(
      '[valantis-khype-0x0000000000000000000000000000000000000000] ValantisKHype: Insufficient Liquidity',
    )
  })

  it('should revert calcInByOut token1->token0', () => {
    pool = new ValantisKHypeRPool({
      address: zeroAddress,
      token0: tokenBase('t1', '0xfFaa4a3D97fE9107Cef8a3F48c069F577Ff76cC1', 18),
      token1: tokenBase('t2', '0x5555555555555555555555555555555555555555', 18),
      reserve0: 129140625565023536873908n,
      reserve1: 2785235511146068n,
      amountToken1LendingPool: 551873579480904442235848n,
      maxThresholdToken1: 628457706063433306862979n,
      minThresholdToken1: 10000000000000000000000n,
      feeStepsBitwise: feeStepsBitwise,
      valantisPoolType: ValantisPoolType.kHype,
      totalStaked: 36642454553250780000000000n,
      totalClaimed: 686392064887723091565055n,

      totalSlashing: 0n,
      totalRewards: 59570560171539300000000n,
      totalSupply: 35924793055502112212709150n,
    })
    expect(() => pool.calcInByOut(1e18, true)).toThrow(
      '[valantis-khype-0x0000000000000000000000000000000000000000] ValantisKHype: Insufficient Liquidity',
    )
  })

  it('should serialize and deserialize ValantisKHypeRPool correctly', () => {
    pool = new ValantisKHypeRPool({
      address: zeroAddress,
      token0: tokenBase('t1', '0xfFaa4a3D97fE9107Cef8a3F48c069F577Ff76cC1', 18),
      token1: tokenBase('t2', '0x5555555555555555555555555555555555555555', 18),
      reserve0: 447314014742605162389413n,
      reserve1: 447314014742605162389413n,
      amountToken1LendingPool: 383971796742186704060975n,
      minThresholdToken1: 10000000000000000000000n,
      maxThresholdToken1: 674668323399406364856682n,
      feeStepsBitwise: FEE_STEPS_BITWISE,
      valantisPoolType: ValantisPoolType.kHype,
      totalStaked: 26549645766895830000000000n,
      totalClaimed: 108236862929146903603235n,
      totalSlashing: 0n,
      totalRewards: 25041092325259100000000n,
      totalSupply: 26429040850893150875472393n,
    })
    const result = testPoolSerializationRoundTrip(pool, ValantisKHypeRPool)

    expect(result.success).toBe(true)
    if (!result.success) {
      console.error('Serialization errors:', result.errors)
    }
    expect(result.errors).toHaveLength(0)
  })
})
