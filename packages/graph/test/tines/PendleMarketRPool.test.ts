import { zeroAddress } from 'viem'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { PendleMarketRPool } from '../../src/tines'
import { testPoolSerializationRoundTrip } from './serialization-test-helpers.js'

const tokenBase = (name: string, address = zeroAddress) => ({
  address: address,
  decimals: 18,
  chainId: 80094,
  tokenId: '123',
  name: name,
  symbol: name,
})

describe('PendleMarketRPool', () => {
  let market: PendleMarketRPool

  beforeEach(() => {
    // 2904346 block number
    vi.setSystemTime(new Date('2023-01-01T00:00:00Z'))
    market = new PendleMarketRPool({
      address: zeroAddress,
      token0: tokenBase('x'),
      token1: tokenBase('y'),
      marketState: {
        totalPt: 4451805917683873601689n,
        expiry: 1750896000n,
        totalSy: 26304135022529183127326n,
        scalarRoot: 19588303601862107143n,
        reserveFeePercent: 80,
        lnFeeRateRoot: 9950330853168082n,
        lastLnImpliedRate: 55287733415939755n,
      },
      pyIndex: 1007275151599355497n,
      currTimestamp: 1743082886,
    })
  })

  // it('marketPrecompute', () => {
  //   expect(market).toBeDefined()
  //   const x = market.getMarketPreCompute()
  //   expect(x.rateScalar).eq(79064089220805355055n)
  //   expect(
  //     isApproximatelyEqual(x.totalAsset, 26495501592507999256067n, 1e-15),
  //   ).toBeTruthy()
  //   expect(
  //     isApproximatelyEqual(x.rateAnchor, 1036351639301391965n, 1e-15),
  //   ).toBeTruthy()
  //   expect(
  //     isApproximatelyEqual(x.feeRate, 1002468257700322999n, 1e-16),
  //   ).toBeTruthy()
  // })

  // it('estimateAmount – Deposit direction', () => {
  //   const out = market.estimateAmount(10n ** 18n, true)
  //   expect(isApproximatelyEqual(out, 1021167391184723756n, 1e-15)).toBeTruthy()
  // })

  // it('calcMaxPtOut', () => {
  //   const out = market.calcMaxPtOut(
  //     market.getMarketPreCompute(),
  //     market.marketState.totalPt,
  //   )
  //   expect(
  //     isApproximatelyEqual(out, 2461706629098274259079n, 1e-13),
  //   ).toBeTruthy()
  // })

  // it('initNoOffChain', () => {
  //   const comp = market.getMarketPreCompute()
  //   const estimatedPtOut = market.estimateAmount(10n ** 18n, true)
  //   const _approxState = market.initNoOffChain(
  //     estimatedPtOut,
  //     0n,
  //     market.calcMaxPtOut(comp, market.marketState.totalPt),
  //   )
  // })

  // it('calcOutByIn – Deposit buy', () => {
  //   const { out } = market.calcOutByIn(1e18, true)
  //   expect(isApproximatelyEqual(out, 1018624445044566482n, 1e-15)).toBeTruthy()
  // })

  // it('calcOutByIn – Redeem Sell', () => {
  //   const { out } = market.calcOutByIn(1e18, false)
  //   expect(out).to.eq(Number(976857039577809188n))
  // })

  // it('calcInByOut – Deposit buy', () => {
  //   const { inp } = market.calcInByOut(Number(1018624445044566482n), true)
  //   expect(isApproximatelyEqual(inp, 1e18 - 24788712076832, 1e-15)).toBeTruthy()
  // })

  // it('calcInByOut – Redeem Sell', () => {
  //   const { inp } = market.calcInByOut(Number(976857039577809188n), false)
  //   expect(inp).toBe(1e18)
  // })

  // it('calcInByOut – PT -> SY', () => {
  //   const res = market.calcCurrentPriceWithoutFee(false)
  //   // Taken from ActionMarketAuxStatic(routerStatic).getPtToSyRate
  //   expect(res).toBe(0.9792713796313394)
  // })

  // it('calcInByOut – SY -> PT', () => {
  //   const res = market.calcCurrentPriceWithoutFee(true)
  //   expect(res).toBe(1 / 0.9792713796313394)
  // })

  it('should serialize and deserialize correctly', () => {
    const result = testPoolSerializationRoundTrip(market, PendleMarketRPool)

    expect(result.success).toBe(true)
    if (!result.success) {
      console.error('Serialization errors:', result.errors)
    }
    expect(result.errors).toHaveLength(0)
  })
})
