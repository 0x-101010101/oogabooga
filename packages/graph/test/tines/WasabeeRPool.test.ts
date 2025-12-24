import { zeroAddress } from 'viem'
import { beforeEach, describe, expect, it } from 'vitest'
import { STEP_GAS_CONSUMPTION, UniV3Pool } from '../../src/tines'

const tokenBase = (name: string, address = zeroAddress) => ({
  address: address,
  decimals: 18,
  chainId: 80094,
  tokenId: '123',
  name: name,
  symbol: name,
})

describe('Wasabee Rpool', () => {
  let pool: UniV3Pool

  beforeEach(() => {
    // Approx Block: Wasabee Pool 0xB6B6E240291A4d433A94279C1A68F85e2BF24857 at block 4265191
    pool = new UniV3Pool({
      address: '0xB6B6E240291A4d433A94279C1A68F85e2BF24857',
      token0: tokenBase('token1'),
      token1: tokenBase('token2'),
      fee: 0.01,
      reserve0: 1149504480367400987570n,
      reserve1: 3685475916588049046269n,
      tick: 12838,
      liquidity: 15177871689999933080637n,
      sqrtPriceX96: 150542833326933311631827878429n,
      ticks: [
        {
          index: -887272,
          DLiquidity: 0n,
        },
        {
          index: 12031,
          DLiquidity: 0n,
        },
        {
          index: 12300,
          DLiquidity: 4428854105435691888416n,
        },
        {
          index: 13380,
          DLiquidity: -2783515416966033362898n,
        },
        {
          index: 14080,
          DLiquidity: 0n,
        },
        {
          index: 887271,
          DLiquidity: 0n,
        },
      ],
      nearestTick: 0,
      stepGasCost: STEP_GAS_CONSUMPTION,
      swapGasCostBuy: 0,
      swapGasCostSell: 0,
    })
  })

  it('should calcOutByIn TOKEN1->TOKEN0', () => {
    const value = pool.calcOutByIn(1 * 10 ** 18, true)
    expect(value.out).toBe(Number(3573899830051100700n))
  })

  it('should calcOutByIn TOKEN0->TOKEN1', () => {
    const value = pool.calcOutByIn(1 * 10 ** 18, false)
    expect(value.out).toBe(Number(274194843375252480n))
  })

  it('should calcOutByInReal TOKEN1->TOKEN0', () => {
    const value = pool.calcOutByInReal(1 * 10 ** 18, true)
    expect(value).toBe(Number(3573899830051100700n))
  })

  it('should calcInByOut TOKEN1->TOKEN0', () => {
    const value = pool.calcInByOut(3573899830051100700, true)
    expect(value.inp).toBe(Number(1 * 10 ** 18)) // no fee on mint
  })

  it('should calcInByOut TOKEN0->TOKEN1', () => {
    const value = pool.calcInByOut(274194843375252480, false)
    expect(value.inp).toBe(Number(1 * 10 ** 18 - 100)) // fee only applied on burn
  })

  it('should calcCurrentPriceWithoutFee asset->vault', () => {
    const value = pool.calcCurrentPriceWithoutFee(true)
    expect(value).toBe(3.61044724483898)
  })

  it('should calcCurrentPriceWithoutFee vault->asset', () => {
    const value = pool.calcCurrentPriceWithoutFee(false)
    expect(value).toBe(0.2769739957922023)
  })
})
