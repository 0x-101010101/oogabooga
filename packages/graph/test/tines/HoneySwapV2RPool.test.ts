import { type Address, zeroAddress } from 'viem'
import { describe, expect, it } from 'vitest'
import { HoneySwapRPoolV2 } from '../../src/tines'

const HSV2_ERROR_CODE =
  '[HSV2:0x0000000000000000000000000000000000000000-0x0000000000000000000000000000000000000000-0x0000000000000000000000000000000000000000]'

const BYUSD_ADDRESS = '0x688e72142674041f8f6Af4c808a4045cA1D6aC82' as Address
const USDC_ADDRESS = '0x549943e04f40284185054145c6E4e9568C1D3241' as Address

const mockCapState = {
  [USDC_ADDRESS]: {
    refCollateral: USDC_ADDRESS,
    balance: 36678105948406n,
    refBalance: 36678105948406n,
    relativeCap: 1000000000000000000n,
  },
  [BYUSD_ADDRESS]: {
    refCollateral: USDC_ADDRESS,
    balance: 149711671681414n,
    refBalance: 36678105948406n,
    relativeCap: 180000000000000000000000n,
  },
}

describe('HoneySwapV2Rpool', () => {
  describe('same decimals without fees (BasketModeMint == false BasketModeRedeem == false)', () => {
    const pool = new HoneySwapRPoolV2(
      zeroAddress,
      { address: zeroAddress, decimals: 18, name: 'token0', symbol: 'TKN0' },
      { address: zeroAddress, decimals: 18, name: 'token1', symbol: 'TKN1' },
      0,
      0,
      BigInt(100e18),
      false,
      false,
      true,
      true,
      false,
      true,
      mockCapState,
    )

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

  describe('same decimals without fees (BasketModeMint == true BasketModeRedeem == false)', () => {
    const pool = new HoneySwapRPoolV2(
      zeroAddress,
      { address: zeroAddress, decimals: 18, name: 'token0', symbol: 'TKN0' },
      { address: zeroAddress, decimals: 18, name: 'token1', symbol: 'TKN1' },
      0,
      0,
      BigInt(100e18),
      true,
      false,
      true,
      true,
      false,
      true,
      mockCapState,
    )

    const inAmount = 1.235e18
    const outAmount = inAmount

    it('calcOutByIn zeroToOne should revert', () => {
      expect(() => {
        pool.calcOutByIn(inAmount, true)
      }).toThrowError(HSV2_ERROR_CODE)
    })

    it('calcOutByIn oneToZero', () => {
      const { out, gasSpent } = pool.calcOutByIn(inAmount, false)
      expect(out).toBe(outAmount)
      expect(gasSpent).toBe(pool.swapGasCostSell)
    })

    it('calcInByOut zeroToOne should revert', () => {
      expect(() => {
        pool.calcOutByIn(inAmount, true)
      }).toThrowError(HSV2_ERROR_CODE)
    })

    it('calcInByOut oneToZero', () => {
      const { inp, gasSpent } = pool.calcInByOut(outAmount, false)
      expect(inp).toBe(inAmount)
      expect(gasSpent).toBe(pool.swapGasCostSell)
    })
  })

  describe('same decimals without fees (BasketModeMint == true BasketModeRedeem == true)', () => {
    const pool = new HoneySwapRPoolV2(
      zeroAddress,
      { address: zeroAddress, decimals: 18, name: 'token0', symbol: 'TKN0' },
      { address: zeroAddress, decimals: 18, name: 'token1', symbol: 'TKN1' },
      0.005,
      0.005,
      BigInt(100e18),
      true,
      true,
      true,
      true,
      false,
      true,
      mockCapState,
    )
    const inAmount = 1.235e18
    const outAmount = inAmount * 0.995

    it('calcOutByIn zeroToOne should revert', () => {
      expect(() => {
        pool.calcOutByIn(inAmount, true)
      }).toThrowError(HSV2_ERROR_CODE)
    })

    it('calcOutByIn oneToZero should fail', () => {
      expect(() => {
        pool.calcOutByIn(inAmount, false)
      }).toThrowError(HSV2_ERROR_CODE)
    })

    it('calcInByOut zeroToOne should revert', () => {
      expect(() => {
        pool.calcOutByIn(inAmount, true)
      }).toThrowError(HSV2_ERROR_CODE)
    })

    it('calcInByOut oneToZero', () => {
      expect(() => {
        pool.calcInByOut(outAmount, false)
      }).toThrowError(HSV2_ERROR_CODE)
    })
  })

  describe('same decimals without fees (BasketModeMint == false BasketModeRedeem == true)', () => {
    const pool = new HoneySwapRPoolV2(
      zeroAddress,
      { address: zeroAddress, decimals: 18, name: 'token0', symbol: 'TKN0' },
      { address: zeroAddress, decimals: 18, name: 'token1', symbol: 'TKN1' },
      0.005,
      0.005,
      BigInt(100e18),
      false,
      true,
      true,
      true,
      false,
      true,
      mockCapState,
    )
    const inAmount = 1.235e18
    const outAmount = inAmount * 0.995

    it('calcOutByIn zeroToOne', () => {
      const { out, gasSpent } = pool.calcOutByIn(inAmount, true)
      expect(out).toBe(outAmount)
      expect(gasSpent).toBe(pool.swapGasCostBuy)
    })

    it('calcOutByIn oneToZero should fail', () => {
      expect(() => {
        pool.calcOutByIn(inAmount, false)
      }).toThrowError(HSV2_ERROR_CODE)
    })

    it('calcInByOut zeroToOne', () => {
      const { inp, gasSpent } = pool.calcInByOut(outAmount, true)
      expect(inp).toBe(inAmount)
      expect(gasSpent).toBe(pool.swapGasCostBuy)
    })

    it('calcInByOut oneToZero', () => {
      expect(() => {
        pool.calcInByOut(outAmount, false)
      }).toThrowError(HSV2_ERROR_CODE)
    })
  })

  describe('different decimals with fees', () => {
    const pool = new HoneySwapRPoolV2(
      zeroAddress,
      { address: zeroAddress, decimals: 6, name: 'token0', symbol: 'TKN0' },
      { address: zeroAddress, decimals: 18, name: 'token1', symbol: 'TKN1' },
      0.005,
      0.005,
      BigInt(100e18),
      false,
      false,
      true,
      true,
      false,
      true,
      mockCapState,
    )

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

  describe('different decimals with fees', () => {
    const pool = new HoneySwapRPoolV2(
      zeroAddress,
      { address: zeroAddress, decimals: 6, name: 'token0', symbol: 'TKN0' },
      { address: zeroAddress, decimals: 18, name: 'token1', symbol: 'TKN1' },
      0.005,
      0.002,
      BigInt(100e18),
      false,
      false,
      true,
      true,
      false,
      true,
      mockCapState,
    )

    it('calcOutByIn zeroToOne', () => {
      const inAmount = 1.235e6
      const outAmountMint = 1.235e18 * 0.995

      const { out, gasSpent } = pool.calcOutByIn(inAmount, true)
      expect(out).toBe(outAmountMint)
      expect(gasSpent).toBe(pool.swapGasCostBuy)
    })

    it('calcOutByIn oneToZero', () => {
      const inAmount = 1.235e18
      const outAmountRedeem = 1.235e6 * 0.998
      const { out, gasSpent } = pool.calcOutByIn(inAmount, false)
      expect(out).toBe(outAmountRedeem)
      expect(gasSpent).toBe(pool.swapGasCostSell)
    })

    it('calcInByOut zeroToOne', () => {
      const inAmount = 1.235e6
      const outAmountMint = 1.235e18 * 0.995
      const { inp, gasSpent } = pool.calcInByOut(outAmountMint, true)
      expect(inp).toBe(inAmount)
      expect(gasSpent).toBe(pool.swapGasCostBuy)
    })

    it('calcInByOut oneToZero', () => {
      const inAmount = 1.235e18
      const outAmountRedeem = 1.235e6 * 0.998
      const { inp, gasSpent } = pool.calcInByOut(outAmountRedeem, false)
      expect(inp).toBe(inAmount)
      expect(gasSpent).toBe(pool.swapGasCostSell)
    })
  })

  describe('different decimals without fees', () => {
    const pool = new HoneySwapRPoolV2(
      zeroAddress,
      { address: zeroAddress, decimals: 6, name: 'token0', symbol: 'TKN0' },
      { address: zeroAddress, decimals: 18, name: 'token1', symbol: 'TKN1' },
      0,
      0,
      BigInt(100e18),
      false,
      false,
      true,
      true,
      false,
      true,
      mockCapState,
    )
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

  describe('should revert when insufficent assets', () => {
    const exepectedError =
      '[HSV2:0x0000000000000000000000000000000000000000-0x0000000000000000000000000000000000000000-0x0000000000000000000000000000000000000000] HoneySwap V2: inSufficientAssets'
    const pool = new HoneySwapRPoolV2(
      zeroAddress,
      { address: zeroAddress, decimals: 6, name: 'token0', symbol: 'TKN0' },
      { address: zeroAddress, decimals: 18, name: 'token1', symbol: 'TKN1' },
      0,
      0,
      BigInt(100e18),
      false,
      false,
      true,
      true,
      false,
      false,
      mockCapState,
    )
    const smallDecimalAmount = 1.235e6
    const largeDecimalAmount = 1.235e18

    it('calcOutByIn zeroToOne', () => {
      expect(() => pool.calcOutByIn(smallDecimalAmount, true)).toThrowError(
        exepectedError,
      )
    })

    it('calcOutByIn oneToZero', () => {
      expect(() => pool.calcOutByIn(largeDecimalAmount, false)).toThrowError(
        exepectedError,
      )
    })

    it('calcInByOut zeroToOne', () => {
      expect(() => pool.calcInByOut(largeDecimalAmount, true)).toThrowError(
        exepectedError,
      )
    })

    it('calcInByOut oneToZero', () => {
      expect(() => pool.calcInByOut(smallDecimalAmount, false)).toThrowError(
        exepectedError,
      )
    })
  })
})
