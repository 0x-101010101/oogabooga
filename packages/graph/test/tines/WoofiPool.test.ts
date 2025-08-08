import { parseUnits, zeroAddress } from 'viem'
import { beforeEach, describe, expect, it } from 'vitest'
import { WBERA, WETH } from '../../src/currency'
import { WoofiPoolCore } from '../../src/tines'

describe('WooFi Rpool', () => {
  let poolCore: WoofiPoolCore

  beforeEach(() => {
    poolCore = new WoofiPoolCore(
      zeroAddress,
      zeroAddress,
      zeroAddress,
      zeroAddress,
      [
        {
          token: WBERA[80094].toRToken,
          router: '0x4c4AF8DBc524681930a27b2F1Af5bcC8062E6fB7',
          price: 238621586n,
          spread: 3895996646405321n,
          coeff: 3939937814422n,
          woFeasible: true,
          reserve: 4139829672239354188074n,
          feeRate: 25n,
          maxGamma: 3000000000000000n,
          maxNotionalSwap: 3000000000n,
          capBal: 6004740639592497020928n,
        },
        {
          token: WETH[80094].toRToken,
          router: '0x4c4AF8DBc524681930a27b2F1Af5bcC8062E6fB7',
          price: 372261678503n,
          spread: 1107483541582597n,
          coeff: 1075237319n,
          woFeasible: true,
          reserve: 6100102627959869238n,
          feeRate: 25n,
          maxGamma: 3000000000000000n,
          maxNotionalSwap: 50000000000n,
          capBal: 15000000000000000000n,
        },
        {
          token: {
            symbol: 'QUOTE',
            name: 'QUOTE_TOKEN',
            address: zeroAddress,
            decimals: 6,
          },
          router: '0x4c4AF8DBc524681930a27b2F1Af5bcC8062E6fB7',
          price: 0n,
          spread: 0n,
          coeff: 0n,
          woFeasible: true,
          reserve: 6159869238n,
          feeRate: 0n,
          maxGamma: 0n,
          maxNotionalSwap: 0n,
          capBal: 0n,
        },
      ],
    )
  })

  it('should calcOutByIn TOKEN0->TOKEN1 POOL-CORE', () => {
    const value = poolCore.calcOutByIn(Number(parseUnits('0.001', 18)), 1, 0)
    expect(value).toBe(1547508224303126500)
  })

  it('should calcOutByIn TOKEN0->TOKEN1 POOL-CORE', () => {
    const value = poolCore.calcOutByIn(Number(parseUnits('0.001', 18)), 0, 1)
    expect(value).toBe(635774039777)
  })

  it('should calcOutByIn TOKEN0->TOKEN1 POOL-CORE', () => {
    const value = poolCore.calcCurrentPriceWithoutFee(0, 1)
    expect(value).toBe(635854847811420)
  })
})
