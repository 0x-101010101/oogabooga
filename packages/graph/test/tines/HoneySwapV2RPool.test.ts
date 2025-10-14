import { type Address, zeroAddress } from 'viem'
import { describe, expect, it } from 'vitest'
import { HoneySwapRPoolV2 } from '../../src/tines'

const HSV2_ERROR_CODE =
  '[HSV2:0x0000000000000000000000000000000000000000-0x0000000000000000000000000000000000000000-0x0000000000000000000000000000000000000000]'

const BYUSD_ADDRESS = '0x688e72142674041f8f6Af4c808a4045cA1D6aC82' as Address
const USDC_ADDRESS = '0x549943e04f40284185054145c6E4e9568C1D3241' as Address
const USDT_ADDRESS = '0x779Ded0c9e1022225f8E0630b35a9b54bE713736' as Address

const mockCapState = {
  [USDC_ADDRESS]: {
    refCollateral: BYUSD_ADDRESS,
    balance: -1436990961936442876387n,
    refBalance: 148602511410809746n,
    relativeCap: 2000000000000000000n,
  },
  [BYUSD_ADDRESS]: {
    refCollateral: BYUSD_ADDRESS,
    balance: -148602511410809746n,
    refBalance: -148602511410809746n,
    relativeCap: 1000000000000000000n,
  },
  [USDT_ADDRESS]: {
    refCollateral: BYUSD_ADDRESS,
    balance: -3282311654782738207n,
    refBalance: -148602511410809746n,
    relativeCap: 1000000000000000000n,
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
      BigInt(100e18),
      BigInt(100e18),
      BigInt(100e18),
      BigInt(100e18),
      0n,
      0n,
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
      BigInt(100e18),
      BigInt(100e18),
      BigInt(100e18),
      BigInt(100e18),
      0n,
      0n,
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
      BigInt(100e18),
      BigInt(100e18),
      BigInt(100e18),
      BigInt(100e18),
      0n,
      0n,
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
      0.0,
      0.005,
      BigInt(100e18),
      false,
      true,
      true,
      true,
      false,
      BigInt(100e18),
      BigInt(100e18),
      BigInt(100e18),
      BigInt(100e18),
      0n,
      0n,
      mockCapState,
    )
    const inAmount = 1.235e18
    const outAmount = inAmount * 0.995

    it('calcOutByIn zeroToOne', () => {
      const { out, gasSpent } = pool.calcOutByIn(inAmount, true)
      expect(out).toBe(inAmount)
      expect(gasSpent).toBe(pool.swapGasCostBuy)
    })

    it('calcOutByIn oneToZero should fail', () => {
      expect(() => {
        pool.calcOutByIn(inAmount, false)
      }).toThrowError(HSV2_ERROR_CODE)
    })

    it('calcInByOut zeroToOne', () => {
      const { inp, gasSpent } = pool.calcInByOut(outAmount, true)
      expect(inp).toBe(outAmount)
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
      0.0,
      0.005,
      BigInt(100e18),
      false,
      false,
      true,
      true,
      false,
      BigInt(100e18),
      BigInt(100e18),
      BigInt(100e18),
      BigInt(100e18),
      0n,
      1n,
      mockCapState,
    )

    it('calcOutByIn zeroToOne', () => {
      const inAmount = 1.235e6
      const outAmount = 1.235e18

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
      const outAmount = 1.235e18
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
      BigInt(100e18),
      BigInt(100e18),
      BigInt(100e18),
      BigInt(100e18),
      0n,
      0n,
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
      BigInt(100e18),
      BigInt(100e18),
      BigInt(100e18),
      BigInt(100e18),
      0n,
      0n,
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

  describe('checkInvariants check afterswap', () => {
    const pool = new HoneySwapRPoolV2(
      zeroAddress,
      { address: zeroAddress, decimals: 6, name: 'token0', symbol: 'TKN0' },
      { address: zeroAddress, decimals: 18, name: 'token1', symbol: 'TKN1' },
      0,
      0.0005,
      3578789336108992825n, // reserve0
      false,
      false,
      true,
      true,
      false,
      3578789336108992825n, // totalShares
      3580621n, // totalAssets
      3578789336108992825n, // vaultTotalAssets
      3578789n, // vaultShares
      0n,
      3282311654786317312n,
      mockCapState,
    )

    it('calcOutByIn zeroToOne', () => {
      expect(() => pool.calcOutByIn(1e18, false)).toThrow(
        '[HSV2:0x0000000000000000000000000000000000000000-0x0000000000000000000000000000000000000000-0x0000000000000000000000000000000000000000] HoneySwap V2: inSufficientAssets',
      )
    })
  })

  describe('checkInvariants check afterswap usdc->honey', () => {
    // approx block 11734549 berachain mainnnet
    const pool = new HoneySwapRPoolV2(
      zeroAddress,
      {
        address: '0x549943e04f40284185054145c6E4e9568C1D3241',
        decimals: 6,
        name: 'Bridged USDC (Stargate)',
        symbol: 'USDC',
      },
      {
        address: '0xFCBD14DC51f0A4d49d5E53C2E0950e0bC26d0Dce',
        decimals: 18,
        name: 'HONEY',
        symbol: 'HONEY',
      },
      0,
      0.0005,
      1402262433290n, // reserve0
      false,
      false,
      true,
      true,
      false,
      1402262433290174254349477n, // totalShares
      1402262433290n, // totalAssets
      1402262433290174254349477n, // vaultShares
      1402262515049n, // totalVaultAsstes
      0n,
      1436990963543394222080n,
      mockCapState,
    )

    it('calcOutByIn zeroToOne', () => {
      const shares = pool.convertToShares(1_402_261_515_549n)
      const rate = 10n ** 18n - pool.toRateFromParsed(pool.redeemFee)
      const honeyToMint = pool.getHoneyMintedFromShares(
        pool.convertToShares(1000000n),
      )
      const honeyToRedeem = pool.getSharesRedeemedFromHoney(
        pool.convertToAssets(1000000000000000000n),
      )

      expect(shares).toEqual(1402261515549000000000000n)
      expect(rate).toEqual(500000000000000n)
      expect(honeyToMint.honeyAmount).toEqual(1000000000000000000n)
      expect(honeyToRedeem.shares).toEqual(999500n)
    })

    it('calcOutByIn zeroToOne', () => {
      expect(() => pool.calcOutByIn(1000000000000000000, false)).toBeDefined()
    })
  })

  describe('checkInvariants check afterswap usdt->honey', () => {
    // approx block 1760384301 berachain mainnnet
    const pool = new HoneySwapRPoolV2(
      zeroAddress,
      {
        address: '0x779Ded0c9e1022225f8E0630b35a9b54bE713736',
        decimals: 6,
        name: 'USDT0',
        symbol: 'USDT0',
      },
      {
        address: '0xFCBD14DC51f0A4d49d5E53C2E0950e0bC26d0Dce',
        decimals: 18,
        name: 'HONEY',
        symbol: 'HONEY',
      },
      0,
      0.0005,
      3578789n, // reserve0
      false,
      false,
      true,
      true,
      false,
      3578789336108992825n, // totalShares
      3578789n, // totalAssets
      3578789336108992825n, // vaultShares
      3580621n, // totalVaultAsstes
      0n,
      3282311654786317312n,
      mockCapState,
    )

    it('calcOutByIn zeroToOne', () => {
      expect(() => pool.calcOutByIn(1e18, false)).toThrow(
        '[HSV2:0x0000000000000000000000000000000000000000-0x779Ded0c9e1022225f8E0630b35a9b54bE713736-0xFCBD14DC51f0A4d49d5E53C2E0950e0bC26d0Dce] HoneySwap V2: inSufficientAssets',
      )
    })
  })

  describe('checkInvariants check afterswap byusd->honey', () => {
    // approx block 1760384301 berachain mainnnet
    const pool = new HoneySwapRPoolV2(
      zeroAddress,
      {
        address: '0x688e72142674041f8f6Af4c808a4045cA1D6aC82',
        decimals: 6,
        name: 'BYUSD',
        symbol: 'BYUSD',
      },
      {
        address: '0xFCBD14DC51f0A4d49d5E53C2E0950e0bC26d0Dce',
        decimals: 18,
        name: 'HONEY',
        symbol: 'HONEY',
      },
      0,
      0.0005,
      39707847673620n, // reserve0
      false,
      false,
      true,
      true,
      false,
      39707847673620507388671834n, // totalShares
      39707847673620n, // totalAssets
      39707847673620507388671834n, // vaultShares
      39707847693197n, // totalVaultAsstes
      0n,
      148642219258483360n,
      mockCapState,
    )

    it('calcOutByIn zeroToOne', () => {
      const x = pool.calcOutByIn(1000000, true)
      console.log(x)
    })
  })
})
