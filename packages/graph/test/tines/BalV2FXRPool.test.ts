import type { Address, Hex } from 'viem'
import { beforeEach, describe, expect, it } from 'vitest'
import {
  BalV2FXPoolCore,
  BalV2FXRPool,
  type RToken,
} from '../../src/tines/index'
import { isApproximatelyEqual } from './utils'

const tokenBase = (name: string, address: Address, decimals = 18) => ({
  address: address,
  decimals,
  chainId: 80084,
  tokenId: '123',
  name: name,
  symbol: name,
})

const tokens = [
  {
    symbol: 'NECT',
    address: '0x1cE0a25D13CE4d52071aE7e02Cf1F6606F4C79d3',
    decimals: 18,
  },
  {
    symbol: 'USDC.e',
    address: '0x549943e04f40284185054145c6E4e9568C1D3241',
    decimals: 6,
  },
]

function createBalV2FXRPoolsForMultiPool({
  vault,
  tokens,
  poolId,
  reserves,
  alpha,
  beta,
  lambda,
  delta,
  epsilon,
  tokenFxOracleDecimals,
  tokenLatestFxPrices,
}: {
  vault: Address
  tokens: RToken[]
  poolId: Hex
  reserves: bigint[]
  alpha: bigint
  beta: bigint
  lambda: bigint
  delta: bigint
  epsilon: bigint
  tokenFxOracleDecimals: number[]
  tokenLatestFxPrices: bigint[]
}) {
  const core = new BalV2FXPoolCore({
    vault,
    tokens,
    poolId,
    reserves,
    alpha,
    fee: epsilon,
    beta,
    lambda,
    delta,
    epsilon,
    tokenFxOracleDecimals,
    tokenLatestFxPrices,
  })
  const pools: BalV2FXRPool[] = []
  for (let i = 0; i < tokens.length; ++i)
    for (let j = i + 1; j < tokens.length; ++j)
      pools.push(new BalV2FXRPool(core, i, j, 0, 0))
  return pools
}

describe('BalV2FXRPool', () => {
  let pools: BalV2FXRPool[]

  beforeEach(() => {
    // Block: mainnet 2950574
    pools = createBalV2FXRPoolsForMultiPool({
      vault: '0xBE09E71BDc7b8a50A05F7291920590505e3C7744',
      tokens: tokens.map(({ symbol, address, decimals }) =>
        tokenBase(symbol, address as Address, decimals),
      ),
      poolId:
        '0xb993c9c5e1a02a454ff74fd587cf231923d2dce400020000000000000000000b',
      reserves: [7365230733015723719230n, 2584744168n],
      alpha: 800000000000000000n,
      beta: 480000000000000000n,
      lambda: 300000000000000000n,
      delta: 273437500000000000n,
      epsilon: 40000000000000n,
      tokenFxOracleDecimals: [8, 8],
      tokenLatestFxPrices: [100000000n, 100000000n],
    })
  })

  const tokenDecimals = 6
  const tokenFxRateDecimals = 8
  const rate = 74376600n

  it(`should correctly return 'viewRawAmount'`, async () => {
    const amount36 = 10000n * 10n ** 36n
    const rawAmount = pools[0].core.viewRawAmount(
      amount36,
      tokenDecimals,
      rate,
      tokenFxRateDecimals,
    )

    const expected = '13445088912'
    expect(rawAmount.toString()).to.eq(expected)
  })

  it(`should correctly return large 'viewRawAmount'`, async () => {
    const amount36 = 10000n * 10n ** 45n
    const rawAmount = pools[0].core.viewRawAmount(
      amount36,
      tokenDecimals,
      rate,
      tokenFxRateDecimals,
    )
    const expected = '13445088912372977522'
    expect(rawAmount.toString()).to.eq(expected)
  })

  it(`should correctly return 'viewNumeraireAmount' values`, async () => {
    const amount36 = 13445088912n * 10n ** 36n
    const numerarieAmount = pools[0].core.viewNumeraireAmount(
      amount36,
      tokenDecimals,
      rate,
      tokenFxRateDecimals,
    )
    const expected = 9999999999722592n * 10n ** 24n
    expect(numerarieAmount.toString()).to.eq(expected.toString())
  })

  it('should calcOutByIn token0->token1', () => {
    const value = pools[0].calcOutByIn(1e18, true)
    console.log({ value })
    expect(value.out).toBe(999355)
  })

  it('should calcOutByIn token1->token0', () => {
    const value = pools[0].calcOutByIn(1e6, false)
    console.log({ value })
    expect(isApproximatelyEqual(value.out, 1000075373246163800, 0.00001)).toBe(
      true,
    )
  })

  it('should calcOutByInReal token0->token1', () => {
    const value = pools[0].calcOutByInReal(1e18, true)
    expect(value).toBe(999355)
  })

  it('should calcOutByInReal token1->token0', () => {
    const value = pools[0].calcOutByInReal(1e6, false)
    expect(value).toBe(1000075373246163800)
  })

  it('should calcInByOut token1->token0', () => {
    const value = pools[0].calcInByOut(1e18, false)
    expect(isApproximatelyEqual(value.inp, 999924, 0.00001)).toBe(true)
  })

  it('should calcInByOut token0->token1', () => {
    const value = pools[0].calcInByOut(1e6, true)

    expect(isApproximatelyEqual(value.inp, 1000644570833091700n, 0.00001)).toBe(
      true,
    )
  })

  it('should calcCurrentPriceWithoutFee token0->token1', () => {
    const value = pools[0].calcCurrentPriceWithoutFee(true)
    expect(value).toBe(9.99395e-13)
  })

  it('should calcCurrentPriceWithoutFee token1->token0', () => {
    const value = pools[0].calcCurrentPriceWithoutFee(false)
    expect(value).toBe(1000115377861.2783)
  })
})
