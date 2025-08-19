import { zeroAddress } from 'viem'
import { beforeEach, describe, expect, it } from 'vitest'
import { StablePairRPool } from '../../src/tines'

const tokenBase = (name: string, decimals = 18, address = zeroAddress) => ({
  address: address,
  decimals: decimals,
  chainId: 80094,
  tokenId: '123',
  name: name,
  symbol: name,
})

describe('StablePairRPool', () => {
  describe('StablePairRPool same decimals', () => {
    let pool: StablePairRPool

    beforeEach(() => {
      pool = new StablePairRPool(
        '0x3C1F6D843aF17d0d87c6924b633cB500047B67bF',
        tokenBase('WHYPE'),
        tokenBase('LHYPE'),
        0.0002,
        9072727793699732368713n,
        6391805139804031852711n,
        0,
        0,
      )
    })

    it('should calcOutByIn x -> y', () => {
      const value = pool.calcOutByIn(Number(1e18), true)
      expect(value.out).toBe(Number(989424497792159669n))
    })

    it('should calcOutByIn y -> x', () => {
      const value = pool.calcOutByIn(Number(1e18), false)
      expect(value.out).toBe(Number(1010260768708781686n))
    })

    it('should calcInByOut y -> x', () => {
      const value = pool.calcInByOut(Number(989424497792159669n), true)
      expect(value.inp).toBe(Number(1e18))
    })

    it('should calcInByOut y -> x', () => {
      const value = pool.calcInByOut(Number(1010260768708781686n), false)
      expect(value.inp).toBe(Number(1e18))
    })

    it('should calcCurrentPriceWithoutFee x->y', () => {
      const value = pool.calcCurrentPriceWithoutFee(true)
      expect(value).toBe(0.989633895047)
    })

    it('should calcCurrentPriceWithoutFee y->x', () => {
      const value = pool.calcCurrentPriceWithoutFee(false)
      expect(value).toBe(1.01047468663)
    })
  })

  describe('StablePairRPool different decimals', () => {
    let pool: StablePairRPool

    beforeEach(() => {
      pool = new StablePairRPool(
        '0xd64C68F7A93455b2064C0b4AE7BF65Db3bD9Ce57',
        tokenBase('USDT0', 6),
        tokenBase('USDXL'),
        0.0002,
        515003983n,
        447611087086308345657n,
        0,
        0,
      )
    })

    it('should calcOutByIn x -> y', () => {
      const value = pool.calcOutByIn(Number(1e6), true)
      expect(value.out).toBe(Number(999082959007826573n))
    })

    it('should calcOutByIn y -> x', () => {
      const value = pool.calcOutByIn(Number(1e18), false)
      expect(value.out).toBe(Number(1000456))
    })

    it('should calcInByOut y -> x', () => {
      const value = pool.calcInByOut(Number(999082959007826573n), true)
      expect(value.inp).toBe(Number(999998))
    })

    it('should calcInByOut y -> x', () => {
      const value = pool.calcInByOut(Number(1000456n), false)
      expect(value.inp).toBe(Number(999999569295584000n))
    })

    it('should calcCurrentPriceWithoutFee x->y', () => {
      const value = pool.calcCurrentPriceWithoutFee(true)
      expect(value).toBe(Number(999313934786))
    })

    it('should calcCurrentPriceWithoutFee y->x', () => {
      const value = pool.calcCurrentPriceWithoutFee(false)
      expect(value).toBe(Number(1.00068653616e-12))
    })
  })
})
