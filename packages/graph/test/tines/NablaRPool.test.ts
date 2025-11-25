import { type Address, zeroAddress } from 'viem'
import { describe, expect, test } from 'vitest'
import { ChainId } from '../../src'
import { NABLA_PORTAL_ADDRESS } from '../../src/config'
import {
  NablaCurve,
  NablaPoolCore,
  type NablaPoolState,
} from '../../src/tines/nabla'
import { NablaError } from '../../src/tines/nabla/NablaError'
import { isApproximatelyEqual } from './utils'

const tokenBase = (name: string, address: Address, decimals: number) => ({
  address: address,
  decimals,
  chainId: 80094,
  tokenId: '123',
  name: name,
  symbol: name,
})

describe('NablaCurve', () => {
  test('inverse horizontal', () => {
    const curveIn = new NablaCurve(5000000000000000n, 17075887234393789126n)
    const reserveIn = 1000000000000000000000n
    const totalLiabilitiesIn = 1000000000000000000000n
    const reserveWithSlippageIn = 1000000000000000000000n
    const amountIn = 100000000000000000000n
    const decimalsIn = 18
    const effectiveAmountIn = curveIn.inverseHorizontal(
      reserveIn,
      totalLiabilitiesIn,
      reserveWithSlippageIn + amountIn,
      BigInt(decimalsIn),
    )
    expect(effectiveAmountIn).toBe(99997249253573525485n)
  })
})

const poolStates: NablaPoolState[] = [
  {
    router: zeroAddress,
    pool: zeroAddress,
    oracle: zeroAddress,
    asset: tokenBase('RND1', zeroAddress, 18),
    curveBeta: 5000000000000000n,
    curveC: 17075887234393789126n,
    reserve: 1000n * 10n ** 18n,
    reserveWithSlippage: 1000n * 10n ** 18n,
    totalLiabilities: 1000n * 10n ** 18n,
    fee: 300,
    lpFee: 200,
    oraclePrice: BigInt(1e8),
    oraclePricePublishTime: 0,
    maxCoverageRatioForSwapIn: 200n,
  },
  {
    router: zeroAddress,
    pool: zeroAddress,
    oracle: zeroAddress,
    asset: tokenBase('RND2', zeroAddress, 18),
    curveBeta: 5000000000000000n,
    curveC: 17075887234393789126n,
    reserve: 1000n * 10n ** 18n,
    reserveWithSlippage: 1000n * 10n ** 18n,
    totalLiabilities: 1000n * 10n ** 18n,
    fee: 300,
    lpFee: 200,
    oraclePrice: BigInt(1e8),
    oraclePricePublishTime: 0,
    maxCoverageRatioForSwapIn: 200n,
  },
]

const imbalancedPoolStates: NablaPoolState[] = [
  {
    ...poolStates[0],
    reserve: 1099997249253573525485n,
    reserveWithSlippage: 1100n * BigInt(1e18),
  },
  {
    ...poolStates[1],
    reserve: 900052749371053261277n,
    reserveWithSlippage: 900055528992381704580n,
    totalLiabilities: 1000019999449850714705n,
  },
]

const imbalancedPoolStatesDifferentOraclePrices = [
  {
    ...imbalancedPoolStates[0],
    oraclePrice: BigInt(2e8),
  },
  {
    ...imbalancedPoolStates[1],
    oraclePrice: BigInt(1e8),
  },
]

describe('NablaRPool', () => {
  let poolCore

  test('calcOutByIn first token', () => {
    poolCore = new NablaPoolCore(
      NABLA_PORTAL_ADDRESS[ChainId.BERACHAIN],
      zeroAddress,
      poolStates,
      645_397,
    )
    const amountIn = 1e18
    const nablaRPool = poolCore.createRPool()[0]
    const amountOut = nablaRPool.calcOutByIn(amountIn, true)

    expect(amountOut.out).toBeCloseTo(Number(999499447081423335n), 16)
  })

  test('calcOutByIn first token error', () => {
    poolCore = new NablaPoolCore(
      NABLA_PORTAL_ADDRESS[ChainId.BERACHAIN],
      zeroAddress,
      poolStates,
      645_397,
    )
    const nablaRPool = poolCore.createRPool()[0]

    expect(() => nablaRPool.calcOutByIn(1e18, false)).toThrowError(
      new NablaError(
        nablaRPool.address,
        'Only single sided trades are supported',
      ),
    )
  })

  test('calcOutByIn second token', () => {
    poolCore = new NablaPoolCore(
      NABLA_PORTAL_ADDRESS[ChainId.BERACHAIN],
      zeroAddress,
      poolStates,
      645_397,
    )
    const amountIn = 10e18
    const nablaRPool = poolCore.createRPool()[1]
    const amountOut = nablaRPool.calcOutByIn(amountIn, true)

    expect(amountOut.out).toBeCloseTo(Number(9994944708456040182n), 16)
  })

  test('swapExactInput first token imbalanced pool', () => {
    poolCore = new NablaPoolCore(
      NABLA_PORTAL_ADDRESS[ChainId.BERACHAIN],
      zeroAddress,
      imbalancedPoolStates,
      645_397,
    )
    const amountIn = 1e18
    const nablaRPool = poolCore.createRPool()[0]
    const amountOut = nablaRPool.calcOutByIn(amountIn, true)

    expect(amountOut.out).toBeCloseTo(Number(999388867509266416n), 16)
  })

  test('swapExactInput second token imbalanced pool', () => {
    poolCore = new NablaPoolCore(
      NABLA_PORTAL_ADDRESS[ChainId.BERACHAIN],
      zeroAddress,
      imbalancedPoolStates,
      645_397,
    )
    const amountIn = 100e18
    const nablaRPool = poolCore.createRPool()[1]
    const amountOut = nablaRPool.calcOutByIn(amountIn, true)

    expect(amountOut.out).toBeCloseTo(Number(99955528977429623139n), 16)
  })

  test('swapExactInput frist token with imbalanced pool different oracle price', () => {
    poolCore = new NablaPoolCore(
      NABLA_PORTAL_ADDRESS[ChainId.BERACHAIN],
      zeroAddress,
      imbalancedPoolStatesDifferentOraclePrices,
      645_397,
    )
    const amountIn = 1e18
    const nablaRPool = poolCore.createRPool()[0]
    const amountOut = nablaRPool.calcOutByIn(amountIn, true)

    expect(
      isApproximatelyEqual(amountOut.out, Number(1998777172854114531n), 1e-18),
    ).toBe(true)

    const amountOut2 = nablaRPool.calcOutByIn(294.1103e18, true)

    expect(
      isApproximatelyEqual(amountOut2.out, 587714666553705261983n, 1e-15),
    ).toBe(true)
  })

  test('swapExactInput second token with imbalanced pool different oracle price', () => {
    poolCore = new NablaPoolCore(
      NABLA_PORTAL_ADDRESS[ChainId.BERACHAIN],
      zeroAddress,
      imbalancedPoolStatesDifferentOraclePrices,
      645_397,
    )
    const amountIn = 100e18
    const nablaRPool = poolCore.createRPool()[1]
    const amountOut = nablaRPool.calcOutByIn(amountIn, true)

    expect(
      isApproximatelyEqual(amountOut.out, Number(49978449948289449651n), 1e-18),
    ).toBe(true)

    const amountOut2 = nablaRPool.calcOutByIn(73.248e18, true)

    expect(
      isApproximatelyEqual(amountOut2.out, 36608621679774251009n, 1e-16),
    ).toBe(true)
  })

  test('calcOutByInReal first token', () => {
    poolCore = new NablaPoolCore(
      NABLA_PORTAL_ADDRESS[ChainId.BERACHAIN],
      zeroAddress,
      poolStates,
      645_397,
    )
    const nablaRPool = poolCore.createRPool()[0]
    const price = nablaRPool.calcCurrentPriceWithoutFee(true)

    expect(price).toBe(0.9999944677969941)
  })

  test('calcOutByInReal second token', () => {
    poolCore = new NablaPoolCore(
      NABLA_PORTAL_ADDRESS[ChainId.BERACHAIN],
      zeroAddress,
      poolStates,
      645_397,
    )
    const nablaRPool = poolCore.createRPool()[1]
    const price = nablaRPool.calcCurrentPriceWithoutFee(true)

    expect(price).toBe(0.9999944677969941)
  })

  test('calcOutByInReal first token imbalanced', () => {
    poolCore = new NablaPoolCore(
      NABLA_PORTAL_ADDRESS[ChainId.BERACHAIN],
      zeroAddress,
      imbalancedPoolStatesDifferentOraclePrices,
      645_397,
    )
    const nablaRPool = poolCore.createRPool()[0]
    const price = nablaRPool.calcCurrentPriceWithoutFee(true)

    expect(price).toBe(1.9997603822842809)
  })

  test('calcOutByInReal second token imbalanced', () => {
    poolCore = new NablaPoolCore(
      NABLA_PORTAL_ADDRESS[ChainId.BERACHAIN],
      zeroAddress,
      imbalancedPoolStatesDifferentOraclePrices,
      645_397,
    )
    const nablaRPool = poolCore.createRPool()[1]
    const price = nablaRPool.calcCurrentPriceWithoutFee(true)

    expect(price).toBe(0.5000534405312915)
  })
})
