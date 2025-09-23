import { zeroAddress } from 'viem'
import { beforeEach, describe, expect, it } from 'vitest'
import { routeGasEstimates, USDT0, WHYPE } from '../../src'
import {
  BalV3WeightedPoolCore,
  BalV3WeightedRPool,
} from '../../src/tines/balv3/weighted-pool'

const tokens = [WHYPE[999], USDT0[999]]

describe('BalancerV3Weighted (core + RPool) raw pool test', () => {
  let pool: BalV3WeightedRPool
  let core: BalV3WeightedPoolCore

  beforeEach(() => {
    core = new BalV3WeightedPoolCore({
      vault: zeroAddress,
      aggregatorRouter: zeroAddress,
      poolAddress: zeroAddress,
      tokens: [tokens[0].toRToken, tokens[1].toRToken],
      fee: 1000000000000000n,
      reserves: [442114998306327551n, 24_290_912n],
      normalizedWeights: [500000000000000000n, 500000000000000000n],
      tokenRates: [1000000000000000000n, 1000000n],
    })

    pool = new BalV3WeightedRPool(
      core,
      0,
      1,
      routeGasEstimates.BALANCER_V2_WEIGHTED_BUY,
      routeGasEstimates.BALANCER_V2_WEIGHTED_SELL,
    )
  })

  it(`should calc out by in WHYPE -> USDT`, () => {
    const value = pool.calcOutByIn(1e17, true)
    expect(value.out).toBe(4477112)
  })

  it(`should calc out by in USDT -> WHYPE`, () => {
    const value = pool.calcOutByIn(1e6, false)
    expect(value.out).toBe(17464389884315186)
  })

  it(`should calc out by in WHYPE -> USDT`, () => {
    const value = pool.calcInByOut(1e6, true)
    expect(value.inp).toBe(19001297839354196)
  })

  it(`should calc out by in USDT -> WHYPE`, () => {
    const value = pool.calcInByOut(1e17, false)
    expect(value.inp).toBe(7107327)
  })

  it(`should calc out by in USDT -> WHYPE`, () => {
    const value = core.calcCurrentPriceWithoutFee(0, 1)
    expect(value).toBe(1.6843949e-11)
  })

  it(`should calc out by in USDT -> WHYPE`, () => {
    const value = core.calcCurrentPriceWithoutFee(1, 0)
    expect(value).toBe(17481180524.701054)
  })
})
