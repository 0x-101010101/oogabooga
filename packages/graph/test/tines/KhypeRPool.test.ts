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
    pool = new KhypeRPool(
      zeroAddress,
      tokenBase('token0'),
      tokenBase('token1'),
      14473734895002350000000000n,
      14457945694296004365460491n,
      14686631519357790000000n,
      maxUint256,
      5000000000000000000n,

      0n,
      6962535934990100000000n,
    )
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
    expect(value).toBe(999442478978219600)
  })

  it('should calcCurrentPriceWithoutFee correctly', () => {
    const value = pool.calcCurrentPriceWithoutFee(false)
    expect(value).toBe(999442478978219600)
  })
})
