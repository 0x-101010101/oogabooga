import { beforeEach, describe, expect, test } from 'vitest'
import { BurveRPool } from '../../../src/tines/burve/BurveRPool'
import type { Closure } from '../../../src/tines/burve/Closure'
import { DecimalAdjustor } from '../../../src/tines/burve/DecimalAdjustor'
import { MultiPool } from '../../../src/tines/burve/MultiPool'
import { testData } from './types'

describe('Closure', () => {
  let closure: Closure
  let multiPool: MultiPool
  let adjustor: DecimalAdjustor

  beforeEach(() => {
    adjustor = new DecimalAdjustor()

    multiPool = new MultiPool({
      metadata: testData.pool.closure.multiPool.metadata,
      adjustor,
      es: testData.pool.closure.multiPool.es,
      taxes: testData.pool.closure.multiPool.taxes,
      closures: [
        {
          cid: testData.pool.closure.cid,
          balances: testData.pool.closure.balances,
          target: testData.pool.closure.target,
        },
      ],
    })

    closure = multiPool.getClosure(testData.pool.closure.cid)!
  })

  test('should create closure with correct properties', () => {
    expect(closure.cid).toBe(3)
    expect(closure.target).toBe(395883382112267583823n)
    expect(closure.balances).toHaveLength(16)
    expect(closure.balances[0]).toBe(531572807460286317943n)
    expect(closure.balances[1]).toBe(260379362505997961962n)
  })

  test('should generate correct UUID', () => {
    expect(closure.UUID).toBe('0xa1bed164c12cd9479a1049f97bde5b3d6ec21089-3')
  })

  test('should get balance with current flow', () => {
    const initialBalance = closure.getBalance(0)
    expect(initialBalance).toBe(531572807460286317943n)

    closure.applyReserveChange(0, 1000)
    const newBalance = closure.getBalance(0)
    expect(newBalance).toBe(531572807460286317943n + 1000000000000000n)
  })

  test('should apply reserve changes', () => {
    closure.applyReserveChange(0, 100)
    closure.applyReserveChange(0, 200)

    expect(closure.currentFlow[0]).toBe(300000000000000n)
    expect(closure.getBalance(0)).toBe(
      531572807460286317943n + 300000000000000n,
    )
  })

  test('should clean temporary data', () => {
    closure.applyReserveChange(0, 100)
    closure.applyReserveChange(1, 200)

    closure.cleanTmpData()

    expect(closure.currentFlow[0]).toBe(0n)
    expect(closure.currentFlow[1]).toBe(0n)
    expect(closure.getBalance(0)).toBe(531572807460286317943n)
  })

  test('should calculate virtual balance', () => {
    const vBalance = closure.virtualBalance(0)
    expect(vBalance).toBeGreaterThan(0n)
  })

  test('should calculate virtual target', () => {
    const vTarget = closure.virtualTarget(0)
    expect(vTarget).toBeGreaterThan(0n)
  })

  test('should calculate virtual cap', () => {
    const vCap = closure.virtualCap(0)
    expect(vCap).toBeGreaterThan(0n)
  })

  test('should calculate min and max X values', () => {
    const minX = closure.getMinX(0)
    const maxX = closure.getMaxX(0)

    expect(minX).toBeGreaterThan(0n)
    expect(maxX).toBeGreaterThan(minX)
    expect(maxX).toBe(closure.target * 2n - 100000000n)
  })

  test('should create BurveRPools', () => {
    const pools = closure.createBurveRPools()

    // Should only create pools for non-zero balances
    const nonZeroBalances = closure.balances.filter((b) => b > 0n).length
    const expectedPools = (nonZeroBalances * (nonZeroBalances - 1)) / 2

    expect(pools).toHaveLength(expectedPools)
    expect(pools[0]).toBeInstanceOf(BurveRPool)
  })

  test('should throw error for invalid balance index', () => {
    expect(() => closure.getBalance(100)).toThrow()
  })

  test('should throw error for invalid reserve change index', () => {
    expect(() => closure.applyReserveChange(100, 10)).toThrow()
  })

  test('should calculate v and x values', () => {
    const vValue = closure.v(0)
    expect(vValue).toBeGreaterThan(0n)

    const xValue = closure.x(0, vValue)
    expect(xValue).toBeGreaterThan(0n)
  })

  test('should calculate vD value', () => {
    const vDValue = closure.vD(0)
    expect(vDValue).toBeGreaterThan(0n)
  })

  test('should handle swap with taxes', () => {
    const amountIn = 1000000 // 1 USDC
    const amountOut = closure.calcOutByIn(amountIn, 0, 1)

    const tax = multiPool.getTax(0, 1)
    expect(tax).toBeGreaterThan(0)
    expect(amountOut).toBeGreaterThan(0)
  })

  test('should handle vault withdrawal limits', () => {
    const vault = multiPool.metadata.vaults[0]
    if (vault.hasWithdrawLimit) {
      const largeAmount = Number(vault.totalAssets) * 2
      expect(() => closure.calcOutByIn(1, 0, largeAmount)).toThrow()
    }
  })

  test('should track cumulative withdrawals', () => {
    const amountIn = 100000
    const amountOut1 = closure.calcOutByIn(amountIn, 0, 1)

    closure.applyReserveChange(1, amountOut1)
    expect(multiPool.getVaultWithdrawalCounter(1)).toBe(amountOut1)

    const amountOut2 = closure.calcOutByIn(amountIn, 0, 1)
    closure.applyReserveChange(1, amountOut2)
    expect(multiPool.getVaultWithdrawalCounter(1)).toBe(amountOut1 + amountOut2)
  })
})
