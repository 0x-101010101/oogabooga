import { maxUint256, zeroAddress } from 'viem'
import { beforeEach, describe, expect, it } from 'vitest'
import { KhypeRPool } from '../../src/tines'

const tokenBase = (name: string, address = zeroAddress) => ({
  address: address,
  decimals: 18,
  chainId: 80094,
  tokenId: '123',
  name: name,
  symbol: name,
})

describe('KHypeRPool', () => {
  let pool: KhypeRPool

  beforeEach(() => {
    // Approx Block: Bera 3521282
    pool = new KhypeRPool({
      address: zeroAddress,
      token0: tokenBase('token0'),
      token1: tokenBase('token1'),
      totalStaked: 14473734895002350000000000n,
      tokenSupply: 14457945694296004365460491n,
      totalClaimed: 14686631519357790000000n,
      minStakeAmount: 5000000000000000000n,
      maxStakeAmount: maxUint256,
      totalSlashing: 0n,
      totalRewards: 6962535934990100000000n,
    })
  })

  it('should calcOutByIn token0->token1', () => {
    const value = pool.calcOutByIn(5000000000000000000, true)
    expect(value.out).toBe(4997212394891098000)
  })

  it('should calcInByOut token0->token1', () => {
    const value = pool.calcInByOut(4997212394891098000, true)
    expect(value.inp).toBe(5000000000000000000)
  })

  it('should calcCurrentPriceWithoutFee correctly', () => {
    const value = pool.calcCurrentPriceWithoutFee(true)
    expect(value).toBe(0.9994424789782197)
  })

  it('should calcCurrentPriceWithoutFee correctly', () => {
    const value = pool.calcCurrentPriceWithoutFee(false)
    expect(value).toBe(1.000557832024861)
  })
})
