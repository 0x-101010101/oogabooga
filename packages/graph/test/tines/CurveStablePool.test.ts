import type { Address } from 'viem'
import { beforeEach, describe, expect, it, vitest } from 'vitest'
import { ChainId } from '../../src/chain'
import {
  CurveStablePoolCore,
  type CurveStableRPool,
} from '../../src/tines/index'
import { isApproximatelyEqual } from './utils'

const tokenBase = (
  name: string,
  address: Address,
  symbol: string,
  decimals = 18,
) => ({
  address: address,
  decimals,
  chainId: ChainId.HYPER_EVM,
  tokenId: `${address}_${ChainId.HYPER_EVM}`,
  name: name,
  symbol,
})

const errorToleration = 1e-8

const twoTokensSet = [
  {
    name: 'Wrapped Hype',
    address: '0x5555555555555555555555555555555555555555',
    symbol: 'WHYPE',
    decimals: 18,
  },
  {
    name: 'Staked HYPE',
    address: '0xfFaa4a3D97fE9107Cef8a3F48c069F577Ff76cC1',
    symbol: 'stHYPE',
    decimals: 18,
  },
]

const threeTokenSet = [
  {
    name: 'USDeOFT',
    address: '0x5d3a1Ff2b6BAb83b63cd9AD0787074081a52ef34',
    symbol: 'USDe',
    decimals: 18,
  },
  {
    name: 'USDT0',
    address: '0xB8CE59FC3717ada4C02eaDF9682A9e934F625ebb',
    symbol: 'USDT0',
    decimals: 6,
  },
  {
    name: 'hwHLP',
    address: '0x9FD7466f987Fd4C45a5BBDe22ED8aba5BC8D72d1',
    symbol: 'hwHLP',
    decimals: 6,
  },
]

describe(`CurveStablePool - Two Token Pool Chain ${ChainId.HYPER_EVM}`, () => {
  let pools: CurveStableRPool[]
  let core: CurveStablePoolCore

  beforeEach(() => {
    // block 8314654
    core = new CurveStablePoolCore({
      poolAddress: '0xbaBE778ef6aCE022f62e8fAee312D80E3C1D1e13',
      tokens: twoTokensSet.map(({ name, address, decimals, symbol }) =>
        tokenBase(name, address as Address, symbol, decimals),
      ),
      fee: 1000000n,
      reserves: [8282890912279981582n, 24342585806994984957n],
      rateMultipliers: twoTokensSet.map(
        ({ decimals }) => 10n ** BigInt(36 - decimals),
      ),
      offpegFeeMultiplier: 50000000000n,
      initialA: 100000n,
      futureA: 100000n,
      initialATime: 0n,
      futureATime: 0n,
      poolAssetTypes: [0, 0],
    })
    pools = core.createRPool()
  })

  it('should create pools correctly', () => {
    expect(pools).toHaveLength(1) // Only one pair for 2 tokens
    expect(pools[0].token0.symbol).toBe('WHYPE')
    expect(pools[0].token1.symbol).toBe('stHYPE')
    expect(pools[0].fee).toBe(0.0001)
    expect(pools[0].address).toBe('0xbaBE778ef6aCE022f62e8fAee312D80E3C1D1e13')
  })

  it('should handle A parameter ramping', () => {
    const futureTime = BigInt(Date.now() + 86400000) // 24 hours from now
    const newA = 15000n

    core.rampA(newA, futureTime)
    expect(core.futureA).toBe(newA * CurveStablePoolCore.A_PRECISION)
    expect(core.futureATime).toBe(futureTime)
  })

  it('should stop A parameter ramping', () => {
    const futureTime = BigInt(Math.floor((Date.now() + 86400000) / 1000))
    const A = 1500n
    core.rampA(A, futureTime)

    vitest.setSystemTime(new Date(Number(futureTime * 1000n)))

    core.stopRampA()
    expect(core.initialA).toBe(A * CurveStablePoolCore.A_PRECISION)
    expect(core.futureA).toBe(A * CurveStablePoolCore.A_PRECISION)
  })

  it('should update fee parameters', () => {
    const newFee = 5000000n
    const newOffpegMultiplier = 150000000000n

    core.setFee(newFee)
    core.setOffpegFeeMultiplier(newOffpegMultiplier)

    expect(core.fee).toBe(newFee)
    expect(core.offpegFeeMultiplier).toBe(newOffpegMultiplier)
  })

  it(`should calculate out by in for ${twoTokensSet[0].symbol} -> ${twoTokensSet[1].symbol}`, () => {
    const amountIn = 1e18
    const result = pools[0].calcOutByIn(amountIn, true)

    expect(
      isApproximatelyEqual(result.out, 1001373563460062665n, errorToleration),
    ).toBe(true)
  })

  it(`should calculate out by in for ${twoTokensSet[1].symbol} -> ${twoTokensSet[0].symbol}`, () => {
    const amountIn = 1e18
    const result = pools[0].calcOutByIn(amountIn, false)
    expect(
      isApproximatelyEqual(result.out, 997889634934180963n, errorToleration),
    ).toBe(true)
  })

  it(`should calculate in by out for ${twoTokensSet[0].symbol} -> ${twoTokensSet[1].symbol}`, () => {
    const amountOut = 1e18
    const result = pools[0].calcInByOut(amountOut, true)

    expect(
      isApproximatelyEqual(result.inp, 998631545650040872n, errorToleration),
    ).toBe(true)
  })

  it(`should calculate in by out for ${twoTokensSet[1].symbol} -> ${twoTokensSet[0].symbol}`, () => {
    const amountOut = 1e18
    const result = pools[0].calcInByOut(amountOut, false)

    expect(
      isApproximatelyEqual(result.inp, 1002111528313342921n, errorToleration),
    ).toBe(true)
  })

  it('should calculate current price without fee', () => {
    const pool = pools[0]

    const price = pool.calcCurrentPriceWithoutFee(true)

    expect(price).toBe(1.0014942920384127)
  })

  it('should calculate current price without fee', () => {
    const pool = pools[0]

    const price = pool.calcCurrentPriceWithoutFee(false)

    expect(price).toBe(0.9980173719142501)
  })
})

describe(`CurveStablePool - Three Token Pool ${ChainId.HYPER_EVM}`, () => {
  let pools: CurveStableRPool[]

  beforeEach(() => {
    // block 8314654
    pools = new CurveStablePoolCore({
      poolAddress: '0x69F3ac26f615A3517C8193D7D3faF18BB9F22775',
      tokens: threeTokenSet.map(({ name, address, decimals, symbol }) =>
        tokenBase(name, address as Address, symbol, decimals),
      ),
      fee: 4000000n,
      reserves: [18472390450607430566987n, 18593626734n, 20267257914n],
      rateMultipliers: threeTokenSet.map(
        ({ decimals }) => 10n ** BigInt(36 - decimals),
      ),
      offpegFeeMultiplier: 125000000000n,
      initialA: 2000n,
      futureA: 2000n,
      initialATime: 0n,
      futureATime: 0n,
      poolAssetTypes: [0, 0, 0],
    }).createRPool()
  })

  it('should create correct number of pools for 3 tokens', () => {
    expect(pools).toHaveLength(3)
  })

  it('should handle different decimals correctly', () => {
    const usdeUsdt0Pool = pools[0]
    expect(usdeUsdt0Pool.token0.decimals).toBe(18)
    expect(usdeUsdt0Pool.token1.decimals).toBe(6)

    const usdeHwHlpPool = pools[1]
    expect(usdeHwHlpPool.token0.decimals).toBe(18)
    expect(usdeHwHlpPool.token1.decimals).toBe(6)

    const usdt0HwHlpPool = pools[2]
    expect(usdt0HwHlpPool.token0.decimals).toBe(6)
    expect(usdt0HwHlpPool.token1.decimals).toBe(6)
  })

  it('should handle rate multipliers correctly', () => {
    const pool = pools[0]
    const core = pool.core

    expect(core.rateMultipliers[0]).toBe(10n ** 18n) // 36 - 18 = 18 for USDe
    expect(core.rateMultipliers[1]).toBe(10n ** 30n) // 36 - 6 = 30 for USDT0
    expect(core.rateMultipliers[2]).toBe(10n ** 30n) // 36 - 6 = 30 for hwHLP
  })

  //   it(`should calculate out by in for ${threeTokenSet[0].symbol} -> ${threeTokenSet[1].symbol}`, () => {
  //     const usdeUsdt0Pool = pools[0]
  //     const amountIn = 1e18 // 1 USDe
  //     const result = usdeUsdt0Pool.calcOutByIn(amountIn, true)

  //     expect(result.out).toBe(999918)
  //   })

  //   it(`should calculate out by in for ${threeTokenSet[1].symbol} -> ${threeTokenSet[0].symbol}`, () => {
  //     const usdeUsdt0Pool = pools[0]
  //     const amountIn = 1e6
  //     const result = usdeUsdt0Pool.calcOutByIn(amountIn, false)
  //     expect(isApproximatelyEqual(result.out, 999274990735322354n, 1e-5)).toBe(
  //       true,
  //     ) // todo fix this is not good
  //   })

  //   it('should calculate out by in for USDT0 -> hwHLP', () => {
  //     const usdt0HwHlpPool = pools[2]
  //     const amountIn = 1e6
  //     const _result = usdt0HwHlpPool.calcOutByIn(amountIn, true)
  //     console.log({ _result })
  //     // expect(result.out).toBe(995841) // todo fix me
  //   })
  //   it('should calculate out by in for USDT0 -> hwHLP', () => {
  //     const usdt0HwHlpPool = pools[2]
  //     const amountIn = 1e6
  //     const _result = usdt0HwHlpPool.calcOutByIn(amountIn, false)
  //     console.log({ _result })
  //     // expect(result.out).toBe(995841) // todo fix me
  //   })

  //   it(`should calculate in by out for ${threeTokenSet[0].symbol} -> ${threeTokenSet[1].symbol}`, () => {
  //     const usdeUsdt0Pool = pools[0]
  //     const amountOut = 1e6
  //     const result = usdeUsdt0Pool.calcInByOut(amountOut, true)
  //     console.log({ result })
  //     expect(isApproximatelyEqual(result.inp, 1000046484363188214n, 1e-4)).toBe(
  //       true,
  //     ) // todo fix this is not good
  //   })

  //   it(`should calculate in by out for ${threeTokenSet[1].symbol} -> ${threeTokenSet[0].symbol}`, () => {
  //     const usdeUsdt0Pool = pools[0]
  //     const amountOut = 1e18
  //     const result = usdeUsdt0Pool.calcInByOut(amountOut, false)
  //     console.log({ result })
  //     expect(isApproximatelyEqual(result.inp, 1000744, 1e-4)).toBe(true) // todo fix this is not good
  //   })

  //   it(`should calculate in by out for ${threeTokenSet[0].symbol} -> ${threeTokenSet[2].symbol}`, () => {
  //     const usdeHwHlpPool = pools[1]
  //     const amountOut = 1e6
  //     const _result = usdeHwHlpPool.calcInByOut(amountOut, true)
  //     console.log({ _result })
  //     // expect(result.inp).toBe(10039552493491554955n) // todo this is very inaccurate
  //   })

  //   //   it('should calculate current price without fee for USDe -> USDT0', () => {
  //   //     const usdeUsdt0Pool = pools[0]
  //   //     const price = usdeUsdt0Pool.calcCurrentPriceWithoutFee(true) // USDe -> USDT0
  //   //     expect(price).toBe(1.001173e-12)
  //   //   })

  //   //   it('should calculate current price without fee for USDT0 -> USDe', () => {
  //   //     const usdeUsdt0Pool = pools[0]
  //   //     const price = usdeUsdt0Pool.calcCurrentPriceWithoutFee(false) // USDT0 -> USDe
  //   //     expect(price).toBe(998823601803.7626)
  //   //   })

  //   //   it('should calculate current price without fee for USDe -> hwHLP', () => {
  //   //     const usdeHwHlpPool = pools[1]
  //   //     const price = usdeHwHlpPool.calcCurrentPriceWithoutFee(true) // USDe -> hwHLP
  //   //     expect(price).toBe(1.001519e-12)
  //   //   })

  //   //   it('should calculate current price without fee for hwHLP -> USDe', () => {
  //   //     const usdeHwHlpPool = pools[1]
  //   //     const price = usdeHwHlpPool.calcCurrentPriceWithoutFee(false) // hwHLP -> USDe
  //   //     expect(price).toBe(998479219732.1145)
  //   //   })

  //   //   it('should calculate current price without fee for USDT0 -> hwHLP', () => {
  //   //     const usdt0HwHlpPool = pools[2]
  //   //     const price = usdt0HwHlpPool.calcCurrentPriceWithoutFee(true) // USDT0 -> hwHLP
  //   //     expect(price).toBe(1.000343)
  //   //   })

  //   //   it('should calculate current price without fee for hwHLP -> USDT0', () => {
  //   //     const usdt0HwHlpPool = pools[2]
  //   //     const price = usdt0HwHlpPool.calcCurrentPriceWithoutFee(false) // hwHLP -> USDT0
  //   //     expect(price).toBe(0.999653)
  //   // })
})
