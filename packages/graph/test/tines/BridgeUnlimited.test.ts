import { zeroAddress } from 'viem'
import { describe, expect, it } from 'vitest'
import { BridgeUnlimited } from '../../src/tines'

describe('BridgeUnlimited', () => {
  describe('same decimals without fees', () => {
    const pool = new BridgeUnlimited({
      address: zeroAddress,
      token0: {
        address: zeroAddress,
        decimals: 18,
        chainId: 1,
        tokenId: '1_0x0',
        name: 'token0',
        symbol: 'TKN0',
      },
      token1: {
        address: zeroAddress,
        decimals: 18,
        chainId: 1,
        tokenId: '1_0x0',
        name: 'token1',
        symbol: 'TKN1',
      },
      fee: 0,
      swapGasCostBuy: 0,
      swapGasCostSell: 0,
    })
    const inAmount = 1.235e18
    const outAmount = inAmount

    it('calcOutByIn zeroToOne', () => {
      const { out, gasSpent } = pool.calcOutByIn(inAmount, true)
      expect(out).toBe(outAmount)
      expect(gasSpent).toBe(pool.swapGasCostBuy)
    })

    it('calcOutByIn oneToZero', () => {
      const { out, gasSpent } = pool.calcOutByIn(inAmount, false)
      expect(out).toBe(outAmount)
      expect(gasSpent).toBe(pool.swapGasCostSell)
    })

    it('calcInByOut zeroToOne', () => {
      const { inp, gasSpent } = pool.calcInByOut(outAmount, true)
      expect(inp).toBe(inAmount)
      expect(gasSpent).toBe(pool.swapGasCostBuy)
    })

    it('calcInByOut oneToZero', () => {
      const { inp, gasSpent } = pool.calcInByOut(outAmount, false)
      expect(inp).toBe(inAmount)
      expect(gasSpent).toBe(pool.swapGasCostSell)
    })
  })

  describe('same decimals with fees', () => {
    const pool = new BridgeUnlimited({
      address: zeroAddress,
      token0: {
        address: zeroAddress,
        decimals: 18,
        chainId: 1,
        tokenId: '1_0x0',
        name: 'token0',
        symbol: 'TKN0',
      },
      token1: {
        address: zeroAddress,
        decimals: 18,
        chainId: 1,
        tokenId: '1_0x0',
        name: 'token1',
        symbol: 'TKN1',
      },
      fee: 0.005,
      swapGasCostBuy: 0,
      swapGasCostSell: 0,
    })
    const inAmount = 1.235e18
    const outAmount = inAmount * 0.995

    it('calcOutByIn zeroToOne', () => {
      const { out, gasSpent } = pool.calcOutByIn(inAmount, true)
      expect(out).toBe(outAmount)
      expect(gasSpent).toBe(pool.swapGasCostBuy)
    })

    it('calcOutByIn oneToZero', () => {
      const { out, gasSpent } = pool.calcOutByIn(inAmount, false)
      expect(out).toBe(outAmount)
      expect(gasSpent).toBe(pool.swapGasCostSell)
    })

    it('calcInByOut zeroToOne', () => {
      const { inp, gasSpent } = pool.calcInByOut(outAmount, true)
      expect(inp).toBe(inAmount)
      expect(gasSpent).toBe(pool.swapGasCostBuy)
    })

    it('calcInByOut oneToZero', () => {
      const { inp, gasSpent } = pool.calcInByOut(outAmount, false)
      expect(inp).toBe(inAmount)
      expect(gasSpent).toBe(pool.swapGasCostSell)
    })
  })

  describe('different decimals with fees', () => {
    const pool = new BridgeUnlimited({
      address: zeroAddress,
      token0: {
        address: zeroAddress,
        decimals: 6,
        chainId: 1,
        tokenId: '1_0x0',
        name: 'token0',
        symbol: 'TKN0',
      },
      token1: {
        address: zeroAddress,
        decimals: 18,
        chainId: 1,
        tokenId: '1_0x0',
        name: 'token1',
        symbol: 'TKN1',
      },
      fee: 0.005,
      swapGasCostBuy: 0,
      swapGasCostSell: 0,
    })

    it('calcOutByIn zeroToOne', () => {
      const inAmount = 1.235e6
      const outAmount = 1.235e18 * 0.995

      const { out, gasSpent } = pool.calcOutByIn(inAmount, true)
      expect(out).toBe(outAmount)
      expect(gasSpent).toBe(pool.swapGasCostBuy)
    })

    it('calcOutByIn oneToZero', () => {
      const inAmount = 1.235e18
      const outAmount = 1.235e6 * 0.995
      const { out, gasSpent } = pool.calcOutByIn(inAmount, false)
      expect(out).toBe(outAmount)
      expect(gasSpent).toBe(pool.swapGasCostSell)
    })

    it('calcInByOut zeroToOne', () => {
      const inAmount = 1.235e6
      const outAmount = 1.235e18 * 0.995
      const { inp, gasSpent } = pool.calcInByOut(outAmount, true)
      expect(inp).toBe(inAmount)
      expect(gasSpent).toBe(pool.swapGasCostBuy)
    })

    it('calcInByOut oneToZero', () => {
      const inAmount = 1.235e18
      const outAmount = 1.235e6 * 0.995
      const { inp, gasSpent } = pool.calcInByOut(outAmount, false)
      expect(inp).toBe(inAmount)
      expect(gasSpent).toBe(pool.swapGasCostSell)
    })
  })

  describe('different decimals without fees', () => {
    const pool = new BridgeUnlimited({
      address: zeroAddress,
      token0: {
        address: zeroAddress,
        decimals: 6,
        chainId: 1,
        tokenId: '1_0x0',
        name: 'token0',
        symbol: 'TKN0',
      },
      token1: {
        address: zeroAddress,
        decimals: 18,
        chainId: 1,
        tokenId: '1_0x0',
        name: 'token1',
        symbol: 'TKN1',
      },
      fee: 0,
      swapGasCostBuy: 0,
      swapGasCostSell: 0,
    })
    const smallDecimalAmount = 1.235e6
    const largeDecimalAmount = 1.235e18

    it('calcOutByIn zeroToOne', () => {
      const { out, gasSpent } = pool.calcOutByIn(smallDecimalAmount, true)
      expect(out).toBe(largeDecimalAmount)
      expect(gasSpent).toBe(pool.swapGasCostBuy)
    })

    it('calcOutByIn oneToZero', () => {
      const { out, gasSpent } = pool.calcOutByIn(largeDecimalAmount, false)
      expect(out).toBe(smallDecimalAmount)
      expect(gasSpent).toBe(pool.swapGasCostSell)
    })

    it('calcInByOut zeroToOne', () => {
      const { inp, gasSpent } = pool.calcInByOut(largeDecimalAmount, true)
      expect(inp).toBe(smallDecimalAmount)
      expect(gasSpent).toBe(pool.swapGasCostBuy)
    })

    it('calcInByOut oneToZero', () => {
      const { inp, gasSpent } = pool.calcInByOut(smallDecimalAmount, false)
      expect(inp).toBe(largeDecimalAmount)
      expect(gasSpent).toBe(pool.swapGasCostSell)
    })
  })
})
