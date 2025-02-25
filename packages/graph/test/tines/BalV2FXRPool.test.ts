import { isApproximatelyEqual } from '@oogabooga/core'
import type { Address, Hex } from 'viem'
import { beforeEach, describe, expect, it } from 'vitest'
import {
  BalV2FXPoolCore,
  BalV2FXRPool,
  type RToken,
} from '../../src/tines/index'

const tokenBase = (name: string, address: Address) => ({
  address: address,
  decimals: 18,
  chainId: 80084,
  tokenId: '123',
  name: name,
  symbol: name,
})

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
      pools.push(new BalV2FXRPool(core, i, j))
  return pools
}

describe('BalV2FXRPool', () => {
  let pools: BalV2FXRPool[]

  beforeEach(() => {
    // Block: bArtio 7692463
    pools = createBalV2FXRPoolsForMultiPool({
      vault: '0xFDb2925aE2d3E2eacFE927611305e5e56AA5f832',
      tokens: [
        tokenBase('HONEY', '0x0E4aaF1351de4c0264C5c7056Ef3777b41BD8e03'),
        tokenBase('NECT', '0xf5AFCF50006944d17226978e594D4D25f4f92B40'),
      ],
      poolId:
        '0x39fca0a506d01ff9cb727fe8edf088e10f6b431a000200000000000000000004',
      reserves: [14058634000078660815783n, 5014867159034809152277n],
      alpha: BalV2FXPoolCore.convertFromQ64Math(14757395258967641311n), // alpha: 800000000000000000n,
      beta: BalV2FXPoolCore.convertFromQ64Math(5534023222112865503n), // beta: 300000000000000000n,
      lambda: BalV2FXPoolCore.convertFromQ64Math(5534023222112865503n), // delta: 175000000000000000n,
      delta: BalV2FXPoolCore.convertFromQ64Math(3228180212899171550n), // epsilon: 1000000000000000n,
      epsilon: BalV2FXPoolCore.convertFromQ64Math(18446744073709570n), // lambda: 300000000000000000n,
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
    expect(isApproximatelyEqual(value.out, 886680005939372323n, 0.00001)).toBe(
      true,
    )
  })

  it('should calcOutByIn token1->token0', () => {
    const value = pools[0].calcOutByIn(1e18, false)
    expect(isApproximatelyEqual(value.out, 1035938448998745608n, 0.00001)).toBe(
      true,
    )
  })

  it('should calcOutByInReal token0->token1', () => {
    const value = pools[0].calcOutByInReal(1e18, true)
    expect(value).toBe(886680009422392800)
  })

  it('should calcOutByInReal token1->token0', () => {
    const value = pools[0].calcOutByInReal(1e18, false)
    expect(value).toBe(1035938449005261700)
  })

  it('should calcInByOut token1->token0', () => {
    const value = pools[0].calcInByOut(1e18, true)
    expect(isApproximatelyEqual(value.inp, 1127806030966967685n, 0.00001)).toBe(
      true,
    )
  })

  it('should calcInByOut token0->token1', () => {
    const value = pools[0].calcInByOut(1e18, false)
    expect(isApproximatelyEqual(value.inp, 965306974173008596n, 0.00001)).toBe(
      true,
    )
  })

  it('should calcCurrentPriceWithoutFee token0->token1', () => {
    const value = pools[0].calcCurrentPriceWithoutFee(true)
    expect(value).toBe(0.887596)
  })

  it('should calcCurrentPriceWithoutFee token1->token0', () => {
    const value = pools[0].calcCurrentPriceWithoutFee(false)
    expect(value).toBe(1.036986)
  })
})
