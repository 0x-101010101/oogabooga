import { type Address, zeroAddress } from 'viem'
import { describe, expect, it } from 'vitest'
import { HoneySwapRPoolV2 } from '../../src/tines'

describe('HoneySwapV2Rpool', () => {
  describe.skip('same decimals without fees (BasketMode = true)', () => {
    const pool = new HoneySwapRPoolV2(
      zeroAddress,
      { address: zeroAddress, decimals: 18, name: 'token0', symbol: 'TKN0' },
      { address: zeroAddress, decimals: 18, name: 'token1', symbol: 'TKN1' },
      0,
      BigInt(100e18),
      true,
    )
    pool.addRegisteredAsset(pool.token0.address.toLowerCase() as Address, '0x')
    pool.addRegisteredAsset(pool.token0.address.toLowerCase() as Address, '0x')

    pool.updateFactoryWeights(zeroAddress, 589465603569337074n)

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

  describe.skip('same decimals without fees (BasketMode = false)', () => {
    const pool = new HoneySwapRPoolV2(
      zeroAddress,
      { address: zeroAddress, decimals: 18, name: 'token0', symbol: 'TKN0' },
      { address: zeroAddress, decimals: 18, name: 'token1', symbol: 'TKN1' },
      0,
      BigInt(100e18),
      false,
    )
    pool.addRegisteredAsset(pool.token0.address.toLowerCase() as Address, '0x')
    pool.addRegisteredAsset(pool.token0.address.toLowerCase() as Address, '0x')

    pool.updateFactoryWeights(zeroAddress, 589465603569337074n)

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

  describe.skip('same decimals with fees (BasketMode = true)', () => {
    const pool = new HoneySwapRPoolV2(
      zeroAddress,
      { address: zeroAddress, decimals: 18, name: 'token0', symbol: 'TKN0' },
      { address: zeroAddress, decimals: 18, name: 'token1', symbol: 'TKN1' },
      0.005,
      BigInt(100e18),
      false,
    )

    pool.addRegisteredAsset(pool.token0.address.toLowerCase() as Address, '0x')
    pool.addRegisteredAsset(pool.token0.address.toLowerCase() as Address, '0x')

    pool.updateFactoryWeights(zeroAddress, 589465603569337074n)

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

  describe.skip('same decimals with fees (BasketMode = false)', () => {
    const pool = new HoneySwapRPoolV2(
      zeroAddress,
      { address: zeroAddress, decimals: 18, name: 'token0', symbol: 'TKN0' },
      { address: zeroAddress, decimals: 18, name: 'token1', symbol: 'TKN1' },
      0.005,
      BigInt(100e18),
      false,
    )

    pool.addRegisteredAsset(pool.token0.address.toLowerCase() as Address, '0x')
    pool.addRegisteredAsset(pool.token0.address.toLowerCase() as Address, '0x')

    pool.updateFactoryWeights(zeroAddress, 589465603569337074n)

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

  describe('different decimals with fees (BasketMode = false)', () => {
    const pool = new HoneySwapRPoolV2(
      zeroAddress,
      { address: zeroAddress, decimals: 6, name: 'token0', symbol: 'TKN0' },
      { address: zeroAddress, decimals: 18, name: 'token1', symbol: 'TKN1' },
      0.005,
      BigInt(100e18),
      false,
    )

    pool.addRegisteredAsset(pool.token0.address.toLowerCase() as Address, '0x')
    pool.addRegisteredAsset(pool.token0.address.toLowerCase() as Address, '0x')

    pool.updateFactoryWeights(zeroAddress, 589465603569337074n)

    it('calcOutByIn zeroToOne', () => {
      const inAmount = 1.235e6
      const outAmount =
        ((1.235e18 * Number(589465603569337074n)) / 1e18) * 0.995

      const { out, gasSpent } = pool.calcOutByIn(inAmount, true)
      expect(out).toBe(outAmount)
      expect(gasSpent).toBe(pool.swapGasCost)
    })

    it('calcOutByIn oneToZero', () => {
      const inAmount = 1.235e18
      const outAmount = ((1.235e6 * Number(589465603569337074n)) / 1e18) * 0.995
      const { out, gasSpent } = pool.calcOutByIn(inAmount, false)
      expect(out).toBe(Math.floor(outAmount))
      expect(gasSpent).toBe(pool.swapGasCost)
    })

    it('calcInByOut zeroToOne', () => {
      const inAmount = 1.235e6
      const outAmount = 1.235e18 * 0.995
      const { inp, gasSpent } = pool.calcInByOut(outAmount, true)
      expect(inp).toBe(inAmount)
      expect(gasSpent).toBe(pool.swapGasCost)
    })

    it('calcInByOut oneToZero', () => {
      const inAmount = 1.235e18
      const outAmount = 1.235e6 * 0.995
      const { inp, gasSpent } = pool.calcInByOut(outAmount, false)
      expect(inp).toBe(inAmount)
      expect(gasSpent).toBe(pool.swapGasCost)
    })
  })

  describe('different decimals with fees (BasketMode = true)', () => {
    const pool = new HoneySwapRPoolV2(
      zeroAddress,
      { address: zeroAddress, decimals: 6, name: 'token0', symbol: 'TKN0' },
      { address: zeroAddress, decimals: 18, name: 'token1', symbol: 'TKN1' },
      0.005,
      BigInt(100e18),
      true,
    )

    pool.addRegisteredAsset(pool.token0.address.toLowerCase() as Address, '0x')
    pool.addRegisteredAsset(pool.token0.address.toLowerCase() as Address, '0x')

    pool.updateFactoryWeights(zeroAddress, 589465603569337074n)

    it('calcOutByIn zeroToOne', () => {
      const inAmount = 1.235e6
      const outAmount =
        ((1.235e18 * Number(589465603569337074n)) / 1e18) * 0.995

      const { out, gasSpent } = pool.calcOutByIn(inAmount, true)
      expect(out).toBe(Math.floor(outAmount))
      expect(gasSpent).toBe(pool.swapGasCost)
    })

    it('calcOutByIn oneToZero', () => {
      const inAmount = 1.235e18
      const outAmount = ((1.235e6 * Number(589465603569337074n)) / 1e18) * 0.995

      const { out, gasSpent } = pool.calcOutByIn(inAmount, false)
      expect(out).toBe(Math.floor(outAmount))
      expect(gasSpent).toBe(pool.swapGasCost)
    })

    it('calcInByOut oneToZero', () => {
      const inAmount = 1.235e18
      const outAmount = 1.235e6 * 0.995
      const { inp, gasSpent } = pool.calcInByOut(outAmount, false)
      expect(inp).toBe(inAmount)
      expect(gasSpent).toBe(pool.swapGasCost)
    })
  })

  describe.skip('different decimals without fees (BasketMode = true)', () => {
    const pool = new HoneySwapRPoolV2(
      zeroAddress,
      { address: zeroAddress, decimals: 6, name: 'token0', symbol: 'TKN0' },
      { address: zeroAddress, decimals: 18, name: 'token1', symbol: 'TKN1' },
      0,
      BigInt(10e18),
      true,
    )

    pool.addRegisteredAsset(pool.token0.address.toLowerCase() as Address, '0x')
    pool.addRegisteredAsset(pool.token0.address.toLowerCase() as Address, '0x')

    pool.updateFactoryWeights(zeroAddress, 589465603569337074n)

    const smallDecimalAmount = 1.235e6
    const largeDecimalAmount = 1.235e18

    it('calcOutByIn zeroToOne', () => {
      const { out, gasSpent } = pool.calcOutByIn(smallDecimalAmount, true)
      expect(out).toBe(largeDecimalAmount)
      expect(gasSpent).toBe(pool.swapGasCost)
    })

    it('calcOutByIn oneToZero', () => {
      const { out, gasSpent } = pool.calcOutByIn(largeDecimalAmount, false)
      expect(out).toBe(smallDecimalAmount)
      expect(gasSpent).toBe(pool.swapGasCost)
    })

    it('calcInByOut zeroToOne', () => {
      const { inp, gasSpent } = pool.calcInByOut(largeDecimalAmount, true)
      expect(inp).toBe(smallDecimalAmount)
      expect(gasSpent).toBe(pool.swapGasCost)
    })

    it('calcInByOut oneToZero', () => {
      const { inp, gasSpent } = pool.calcInByOut(smallDecimalAmount, false)
      expect(inp).toBe(largeDecimalAmount)
      expect(gasSpent).toBe(pool.swapGasCost)
    })
  })

  describe.skip('different decimals without fees (BasketMode = false)', () => {
    const pool = new HoneySwapRPoolV2(
      zeroAddress,
      { address: zeroAddress, decimals: 6, name: 'token0', symbol: 'TKN0' },
      { address: zeroAddress, decimals: 18, name: 'token1', symbol: 'TKN1' },
      0,
      BigInt(10e18),
      false,
    )

    pool.addRegisteredAsset(pool.token0.address.toLowerCase() as Address, '0x')
    pool.addRegisteredAsset(pool.token0.address.toLowerCase() as Address, '0x')

    pool.updateFactoryWeights(zeroAddress, 589465603569337074n)

    const smallDecimalAmount = 1.235e6
    const largeDecimalAmount = 1.235e18

    it('calcOutByIn zeroToOne', () => {
      const { out, gasSpent } = pool.calcOutByIn(smallDecimalAmount, true)
      expect(out).toBe(largeDecimalAmount)
      expect(gasSpent).toBe(pool.swapGasCost)
    })

    it('calcOutByIn oneToZero', () => {
      const { out, gasSpent } = pool.calcOutByIn(largeDecimalAmount, false)
      expect(out).toBe(smallDecimalAmount)
      expect(gasSpent).toBe(pool.swapGasCost)
    })

    it('calcInByOut zeroToOne', () => {
      const { inp, gasSpent } = pool.calcInByOut(largeDecimalAmount, true)
      expect(inp).toBe(smallDecimalAmount)
      expect(gasSpent).toBe(pool.swapGasCost)
    })

    it('calcInByOut oneToZero', () => {
      const { inp, gasSpent } = pool.calcInByOut(smallDecimalAmount, false)
      expect(inp).toBe(largeDecimalAmount)
      expect(gasSpent).toBe(pool.swapGasCost)
    })
  })
})
