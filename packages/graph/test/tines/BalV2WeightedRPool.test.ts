import { isApproximatelyEqual } from '@oogabooga/core'
import type { Address, Hex } from 'viem'
import { beforeEach, describe, expect, it } from 'vitest'
import {
  BalV2WeightedPoolCore,
  BalV2WeightedRPool,
  type RToken,
} from '../../src/tines/index'
import { digitPrecision } from './utils'

const tokenBase = (name: string, address: Address) => ({
  address: address,
  decimals: 18,
  chainId: 80084,
  tokenId: '123',
  name: name,
  symbol: name,
})

function createBalV2WeightedRPoolsForMultiPool(
  vault: Address,
  tokens: RToken[],
  poolId: Hex,
  fee: number,
  reserves: bigint[],
  weights: number[],
) {
  const core = new BalV2WeightedPoolCore({
    vault,
    tokens,
    poolId,
    fee: BigInt(fee),
    reserves,
    weights,
  })
  const pools: BalV2WeightedRPool[] = []
  for (let i = 0; i < tokens.length; ++i)
    for (let j = i + 1; j < tokens.length; ++j)
      pools.push(new BalV2WeightedRPool(core, i, j))
  return pools
}

describe('BalV2WeightedRPool', () => {
  let pools: BalV2WeightedRPool[]

  beforeEach(() => {
    // Block: bArtio 5948814
    pools = createBalV2WeightedRPoolsForMultiPool(
      '0xFDb2925aE2d3E2eacFE927611305e5e56AA5f832',
      [
        tokenBase('BURR', '0x1Bc1A92fcDf8Df49d6E2B62f62a7ccf665c9d9A7'),
        tokenBase('shSOL', '0x3176d5566350a92EB5f0283a4c137746694f03ee'),
        tokenBase('shETH', '0x3C27c17BF6C2f9e2d1041c8EEFcaBd9c332AfeE3'),
        tokenBase('hTIA', '0x3dB20AEfcd234465C981B87Da025711c91aDD2C3'),
        tokenBase('shTIA', '0x47256DBb5C91917e87a26B2020899256c4E1f1ad'),
        tokenBase('hSOL', '0x482c38Cd33e79A3E3C1CcE792a72d41BaFFFd416'),
        tokenBase('hETH', '0x501Dbf23C2b004D751496ADC073dA3727c5Fe80f'),
      ],
      '0x15204b95373bbbd3823a94d7e001c340b80c539b000100000000000000000008',
      0.001 * 1e18,
      [
        20000000000000000000000n,
        142085000000000000000n,
        7716000000000000000n,
        3929270000000000000000n,
        3929270000000000000000n,
        140085000000000000000n,
        7607571435020669214n,
      ],
      [
        143000000000000000, 142800000000000000, 142900000000000000,
        142800000000000000, 142800000000000000, 142800000000000000,
        142900000000000000,
      ],
    )
  })

  it('should calcOutByIn token0->token1', () => {
    const value = pools[0].calcOutByIn(1e18, true)
    expect(
      isApproximatelyEqual(value.out, 7106730498815033, digitPrecision(9)),
    ).toBe(true)
  })

  it('should calcOutByIn token1->token0', () => {
    const value = pools[0].calcOutByIn(1e18, false)
    expect(
      isApproximatelyEqual(value.out, 139443638610181130000, digitPrecision(9)),
    ).toBe(true)
  })

  it('should calcOutByInReal token0->token1', () => {
    const value = pools[0].calcOutByInReal(1e18, true)
    expect(
      isApproximatelyEqual(value, 7106730498815033, digitPrecision(9)),
    ).toBe(true)
  })

  it('should calcOutByInReal token1->token0', () => {
    const value = pools[0].calcOutByInReal(1e18, false)
    expect(
      isApproximatelyEqual(value, 139443638610181130000, digitPrecision(9)),
    ).toBe(true)
  })

  it('should calcInByOut token1->token0', () => {
    // This is 1e17 on purpose
    const value = pools[0].calcInByOut(0.1e18, true)
    expect(
      isApproximatelyEqual(
        value.inp,
        Number('14080367748850930000'),
        digitPrecision(9),
      ),
    ).toBe(true)
  })

  it('should calcInByOut token0->token1', () => {
    const value = pools[0].calcInByOut(1e18, false)
    expect(
      isApproximatelyEqual(value.inp, 7121677585934085, digitPrecision(9)),
    ).toBe(true)
  })

  it('should calcCurrentPriceWithoutFee token0->token1', () => {
    const value = pools[0].calcCurrentPriceWithoutFee(true)
    expect(value).toBe(0.007114199929971988)
  })

  it('should calcCurrentPriceWithoutFee token1->token0', () => {
    const value = pools[0].calcCurrentPriceWithoutFee(false)
    expect(value).toBe(140.5639439210893)
  })
})
