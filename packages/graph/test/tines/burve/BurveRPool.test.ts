import { beforeEach, describe, expect, test } from 'vitest'
import { BurveRPool } from '../../../src/tines/burve/BurveRPool'
import { DecimalAdjustor } from '../../../src/tines/burve/DecimalAdjustor'
import { MultiPool } from '../../../src/tines/burve/MultiPool'
import { isApproximatelyEqual } from '../utils'
import { burveRPoolTestData } from './types'

const error = 1e-8 // accepted tolerance percentage
describe('BurveRPool', () => {
  let pool: BurveRPool

  beforeEach(() => {
    const adjustor = new DecimalAdjustor()

    const multiPool = new MultiPool({
      metadata: burveRPoolTestData.pool.closure.multiPool.metadata,
      adjustor,
      es: burveRPoolTestData.pool.closure.multiPool.es,
      taxes: burveRPoolTestData.pool.closure.multiPool.taxes,
      closures: [
        {
          cid: burveRPoolTestData.pool.closure.cid,
          balances: burveRPoolTestData.pool.closure.balances,
          target: burveRPoolTestData.pool.closure.target,
        },
      ],
    })

    pool = new BurveRPool(
      multiPool,
      burveRPoolTestData.pool.closure.cid,
      0, // USDC.e index
      2, // HONEY index
      60000, // gas cost sell
      60000, // gas cost buy
    )
  })

  test('should have the correct tokens set', () => {
    expect(pool.token0.symbol).toBe('USDC.e')
    expect(pool.token1.symbol).toBe('HONEY')
  })

  test('should calcOutByIn USDC.e -> HONEY', () => {
    const value = pool.calcOutByIn(1e6, true)

    expect(isApproximatelyEqual(value.out, 998947663888351769n, error)).toBe(
      true,
    )
  })

  test('should calcOutByIn HONEY -> USDC.e', () => {
    const value = pool.calcOutByIn(1e18, false)

    expect(value.out).toBe(999650)
  })

  test('should calcInByOut USDC.e -> HONEY', () => {
    const value = pool.calcInByOut(1e18, true)

    expect(value.inp).toBe(1001054)
  })

  test('should calcInByOut HONEY -> USDC.e', () => {
    const value = pool.calcInByOut(1e6, false)

    expect(value.inp).toBe(Number(1000349314761380200))
  })

  test('should calcCurrentPriceWithoutFee USDC.e -> HONEY', () => {
    const value = pool.calcCurrentPriceWithoutFee(true)
    expect(value).toBe(999648243370.5898)
  })

  test('should calcCurrentPriceWithoutFee HONEY -> USDC.e', () => {
    const value = pool.calcCurrentPriceWithoutFee(false)
    expect(value).toBe(1.0003518804056755e-12)
  })
})
