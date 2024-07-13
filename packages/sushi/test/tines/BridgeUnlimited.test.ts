import { zeroAddress } from 'viem'
import { describe, expect, it } from 'vitest'
import { BridgeUnlimited } from '../../src/tines'

describe('BridgeUnlimited', () => {
  describe('same decimals without fees', () => {
    const pool = new BridgeUnlimited(
      zeroAddress,
      { address: zeroAddress, decimals: 18, name: 'token0', symbol: 'TKN0' },
      { address: zeroAddress, decimals: 18, name: 'token1', symbol: 'TKN1' },
      0,
    )
    const inAmount = 1.235e18
    const outAmount = inAmount

    it('calcOutByIn zeroToOne', () => {
      const { out, gasSpent } = pool.calcOutByIn(inAmount, true)
      expect(out).toBe(outAmount)
      expect(gasSpent).toBe(pool.swapGasCost)
    })

    it('calcOutByIn oneToZero', () => {
      const { out, gasSpent } = pool.calcOutByIn(inAmount, false)
      expect(out).toBe(outAmount)
      expect(gasSpent).toBe(pool.swapGasCost)
    })

    it('calcInByOut zeroToOne', () => {
      const { inp, gasSpent } = pool.calcInByOut(inAmount, true)
      expect(inp).toBe(outAmount)
      expect(gasSpent).toBe(pool.swapGasCost)
    })

    it('calcInByOut oneToZero', () => {
      const { inp, gasSpent } = pool.calcInByOut(inAmount, false)
      expect(inp).toBe(outAmount)
      expect(gasSpent).toBe(pool.swapGasCost)
    })
  })

  describe('same decimals with fees', () => {
    const pool = new BridgeUnlimited(
      zeroAddress,
      { address: zeroAddress, decimals: 18, name: 'token0', symbol: 'TKN0' },
      { address: zeroAddress, decimals: 18, name: 'token1', symbol: 'TKN1' },
      0.005,
    )
    const inAmount = 1.235e18
    const outAmount = inAmount * 0.995

    it('calcOutByIn zeroToOne', () => {
      const { out, gasSpent } = pool.calcOutByIn(inAmount, true)
      expect(out).toBe(outAmount)
      expect(gasSpent).toBe(pool.swapGasCost)
    })

    it('calcOutByIn oneToZero', () => {
      const { out, gasSpent } = pool.calcOutByIn(inAmount, false)
      expect(out).toBe(outAmount)
      expect(gasSpent).toBe(pool.swapGasCost)
    })

    it('calcInByOut zeroToOne', () => {
      const { inp, gasSpent } = pool.calcInByOut(outAmount, true)
      expect(inp).toBe(inAmount)
      expect(gasSpent).toBe(pool.swapGasCost)
    })

    it('calcInByOut oneToZero', () => {
      const { inp, gasSpent } = pool.calcInByOut(outAmount, false)
      expect(inp).toBe(inAmount)
      expect(gasSpent).toBe(pool.swapGasCost)
    })
  })

  describe('different decimals with fees', () => {
    const pool = new BridgeUnlimited(
      zeroAddress,
      { address: zeroAddress, decimals: 6, name: 'token0', symbol: 'TKN0' },
      { address: zeroAddress, decimals: 18, name: 'token1', symbol: 'TKN1' },
      0.005,
    )
    const inAmount = 1.235e6
    const outAmount = 1.235e18 * 0.995

    it('calcOutByIn zeroToOne', () => {
      const { out, gasSpent } = pool.calcOutByIn(inAmount, true)
      expect(out).toBe(outAmount)
      expect(gasSpent).toBe(pool.swapGasCost)
    })

    it('calcOutByIn oneToZero', () => {
      const { out, gasSpent } = pool.calcOutByIn(inAmount, false)
      expect(out).toBe(outAmount)
      expect(gasSpent).toBe(pool.swapGasCost)
    })

    it('calcInByOut zeroToOne', () => {
      const { inp, gasSpent } = pool.calcInByOut(outAmount, true)
      expect(inp).toBe(inAmount)
      expect(gasSpent).toBe(pool.swapGasCost)
    })

    it('calcInByOut oneToZero', () => {
      const { inp, gasSpent } = pool.calcInByOut(outAmount, false)
      expect(inp).toBe(inAmount)
      expect(gasSpent).toBe(pool.swapGasCost)
    })
  })

  describe('different decimals without fees', () => {
    const pool = new BridgeUnlimited(
      zeroAddress,
      { address: zeroAddress, decimals: 6, name: 'token0', symbol: 'TKN0' },
      { address: zeroAddress, decimals: 18, name: 'token1', symbol: 'TKN1' },
      0,
    )
    const inAmount = 1.235e6
    const outAmount = 1.235e18

    it('calcOutByIn zeroToOne', () => {
      const { out, gasSpent } = pool.calcOutByIn(inAmount, true)
      expect(out).toBe(outAmount)
      expect(gasSpent).toBe(pool.swapGasCost)
    })

    it('calcOutByIn oneToZero', () => {
      const { out, gasSpent } = pool.calcOutByIn(inAmount, false)
      expect(out).toBe(outAmount)
      expect(gasSpent).toBe(pool.swapGasCost)
    })

    it('calcInByOut zeroToOne', () => {
      const { inp, gasSpent } = pool.calcInByOut(outAmount, true)
      expect(inp).toBe(inAmount)
      expect(gasSpent).toBe(pool.swapGasCost)
    })

    it('calcInByOut oneToZero', () => {
      const { inp, gasSpent } = pool.calcInByOut(outAmount, false)
      expect(inp).toBe(inAmount)
      expect(gasSpent).toBe(pool.swapGasCost)
    })
  })
})
