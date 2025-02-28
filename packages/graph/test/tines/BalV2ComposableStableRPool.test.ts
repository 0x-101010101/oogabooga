import type { Address, Hex } from 'viem'
import { beforeEach, describe, expect, it } from 'vitest'
import { routeGasEstimates } from '../../src/router'
import {
  BalV2ComposableStablePoolCore,
  BalV2ComposableStableRPool,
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

const error = 0.00001 // accepted tolerance percentage

const tokens = [
  {
    symbol: 'HONEY',
    address: '0x0E4aaF1351de4c0264C5c7056Ef3777b41BD8e03',
    decimals: 18,
  },
  {
    symbol: 'USDC',
    address: '0xd6D83aF58a19Cd14eF3CF6fe848C9A4d21e5727c',
    decimals: 6,
  },
  {
    symbol: 'NECT',
    address: '0xf5AFCF50006944d17226978e594D4D25f4f92B40',
    decimals: 18,
  },
]

function createBalV2ComposableStableRPoolsForMultiPool(
  vault: Address,
  tokens: RToken[],
  poolId: Hex,
  fee: number,
  reserves: bigint[],
  ampPrecision: bigint,
  startAmplificationChangeTime: bigint,
  endAmplificationChangeTime: bigint,
  startAmplificationValue: bigint,
  endAmplificationValue: bigint,
) {
  const core = new BalV2ComposableStablePoolCore({
    vault,
    tokens,
    poolId,
    fee: BigInt(fee),
    reserves,
    ampPrecision,
    startAmplificationChangeTime,
    endAmplificationChangeTime,
    startAmplificationValue,
    endAmplificationValue,
  })
  const pools: BalV2ComposableStableRPool[] = []
  for (let i = 0; i < tokens.length; ++i)
    for (let j = i + 1; j < tokens.length; ++j)
      pools.push(
        new BalV2ComposableStableRPool(
          core,
          i,
          j,
          routeGasEstimates.BALANCER_V2_STABLE_BUY,
          routeGasEstimates.BALANCER_V2_STABLE_SELL,
        ),
      )
  return pools
}

describe('BalV2ComposableStablePool', () => {
  let pools: BalV2ComposableStableRPool[]

  beforeEach(() => {
    // Block: bArtio 5948814
    pools = createBalV2ComposableStableRPoolsForMultiPool(
      '0xFDb2925aE2d3E2eacFE927611305e5e56AA5f832',
      tokens.map(({ symbol, address, decimals }) =>
        tokenBase(symbol, address as Address, decimals),
      ),
      '0xf74a682b45f488df08a77dc6af07364e94e4ed98000000000000000000000005',
      0.001 * 1e18,
      [10000000000000000000000n, 9998402392n, 10001599209148275320031n],
      1000n,
      0n,
      0n,
      0n,
      200000n,
    )
  })

  it('should calc out by in HONEY -> USDC', () => {
    const value = pools[0].calcOutByIn(1e18, true)

    expect(value.out).toBe(998998)
  })

  it('should calc out by in USDC -> HONEY', () => {
    const value = pools[0].calcOutByIn(1e6, false)

    expect(isApproximatelyEqual(value.out, 998999297564721343n, error)).toBe(
      true,
    )
  })

  it('should calc out by in HONEY -> NECT', () => {
    const value = pools[1].calcOutByIn(1e18, true)

    expect(value.out).toBe(Number(999000298265315951n))
  })

  it('should calc out by in NECT -> HONEY', () => {
    const value = pools[1].calcOutByIn(1e18, false)

    expect(value.out).toBe(Number(998998708858260292n))
  })

  it('should calc out by in USDC -> NECT', () => {
    const value = pools[2].calcOutByIn(1e6, true)

    expect(isApproximatelyEqual(value.out, 999000092347569274n, error)).toBe(
      true,
    )
  })

  it('should calc out by in NECT -> USDC', () => {
    const value = pools[2].calcOutByIn(1e18, false)

    expect(value.out).toBe(998997)
  })

  it('should calc out by in real HONEY -> USDC', () => {
    const value = pools[0].calcOutByInReal(1e18, true)

    expect(value).toBe(998998)
  })

  it('should calc out by in real USDC -> HONEY', () => {
    const value = pools[0].calcOutByInReal(1e6, false)

    expect(isApproximatelyEqual(value, 998999297564721343n, error)).toBe(true)
  })

  it('should calc in by out HONEY -> USDC', () => {
    const value = pools[0].calcInByOut(1e6, true)

    expect(value.inp).toBe(Number(1001002294844410436n))
  })

  it('should calc in by out USDC -> HONEY', () => {
    const value = pools[0].calcInByOut(1e18, false)

    expect(value.inp).toBe(1001000)
  })

  it('should calc current price without fees USDC -> HONEY', () => {
    const value = pools[0].calcCurrentPriceWithoutFee(true)
    expect(value).toBe(9.98375e-13)
  })

  it('should calc current price without fees HONEY -> USDC', () => {
    const value = pools[0].calcCurrentPriceWithoutFee(false)
    expect(value).toBe(1000000297364.7926)
  })
})
