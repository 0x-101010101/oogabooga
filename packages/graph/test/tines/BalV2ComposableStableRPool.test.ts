import type { Address, Hex } from 'viem'
import { beforeEach, describe, expect, it } from 'vitest'
import { routeGasEstimates } from '../../src/router'
import {
  ComposableStablePoolCore,
  ComposableStableRPool,
  type RToken,
} from '../../src/tines/index'
import { isApproximatelyEqual } from './utils'

const tokenBase = (name: string, address: Address, decimals = 18) => ({
  address: address,
  decimals,
  chainId: 80094,
  tokenId: '123',
  name: name,
  symbol: name,
})

const error = 0.00001 // accepted tolerance percentage

const tokens = [
  {
    symbol: 'USDC',
    address: '0x549943e04f40284185054145c6E4e9568C1D3241',
    decimals: 6,
  },
  {
    symbol: 'USDT',
    address: '0x779Ded0c9e1022225f8E0630b35a9b54bE713736',
    decimals: 6,
  },
  {
    symbol: 'USDC.e | USDT0 | HONEY',
    address: '0x976eF125c739b5d2F7Bb8d59045B14367eC6d444',
    decimals: 18,
  },
  {
    symbol: 'HONEY',
    address: '0xFCBD14DC51f0A4d49d5E53C2E0950e0bC26d0Dce',
    decimals: 18,
  },
]

const tokens2 = [
  {
    symbol: 'WETH-beraETH-STABLE',
    address: '0x258d8933B625566fBe057874121783a2808aDafA',
    decimals: 18,
  },
  {
    symbol: 'WETH',
    address: '0x2F6F07CDcf3588944Bf4C42aC74ff24bF56e7590',
    decimals: 18,
  },
  {
    symbol: 'beraETH',
    address: '0x6fc6545d5cDE268D5C7f1e476D444F39c995120d',
    decimals: 18,
  },
]

const tokens3 = [
  {
    symbol: 'WBTC',
    address: '0x0555E30da8f98308EdB960aa94C0Db47230d2B9c',
    decimals: 8,
  },
  {
    symbol: 'WBTC | USDC.e',
    address: '0x4DD76AA7Da1F6E43A5693D901f19C2F48b67875a',
    decimals: 18,
  },
  {
    symbol: 'USDC.e',
    address: '0x549943e04f40284185054145c6E4e9568C1D3241',
    decimals: 6,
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
  tokenRatesCache: bigint[],
) {
  const core = new ComposableStablePoolCore({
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
    tokenRatesCache,
  })
  const pools: ComposableStableRPool[] = []
  for (let i = 0; i < tokens.length; ++i)
    for (let j = i + 1; j < tokens.length; ++j)
      pools.push(
        new ComposableStableRPool(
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
  let pools: ComposableStableRPool[]

  beforeEach(() => {
    // Block: mainnet 2735446
    pools = createBalV2ComposableStableRPoolsForMultiPool(
      '0x4Be03f781C497A489E3cB0287833452cA9B9E80B',
      tokens.map(({ symbol, address, decimals }) =>
        tokenBase(symbol, address as Address, decimals),
      ),
      '0x976ef125c739b5d2f7bb8d59045b14367ec6d44400000000000000000000003a',
      0.0005 * 1e18,
      [
        15813049908n,
        42037534062n,
        2596148429268465470594268801450119n,
        33509725964092698417008n,
      ],
      1000n,
      0n,
      0n,
      0n,
      2500000n,
      [
        1000000000000000000n,
        1000000000000000000n,
        1000000000000000000n,
        1000000000000000000n,
      ],
    )
  })

  it(`should calc out by in USDC -> USDT`, () => {
    const value = pools[0].calcOutByIn(1e6, true)

    expect(value.out).toBe(1000108)
  })
  it(`should calc out by in USDT -> USDC`, () => {
    const value = pools[0].calcOutByIn(1e6, false)

    expect(value.out).toBe(998891)
  })

  it(`should calc out by in USDC -> HONEY`, () => {
    const value = pools[2].calcOutByIn(1e6, true)

    expect(value.out).toBe(1000015191066097700)
  })

  it(`should calc out by in HONEY -> USDC`, () => {
    const value = pools[2].calcOutByIn(1e18, false)

    expect(value.out).toBe(998984)
  })

  it('should calc out by in real HONEY -> USDC', () => {
    const value = pools[2].calcOutByInReal(1e18, false)

    expect(value).toBe(998984)
  })

  it('should calc out by in real USDC -> HONEY', () => {
    const value = pools[2].calcOutByInReal(1e6, true)
    expect(isApproximatelyEqual(value, 1000015191066097700n, error)).toBe(true)
  })

  it('should calc in by out HONEY -> USDC', () => {
    const value = pools[2].calcInByOut(1e6, false)

    expect(value.inp).toBe(Number(1001016049481162000))
  })

  it('should calc in by out USDC -> HONEY', () => {
    const value = pools[2].calcInByOut(1e18, true)

    expect(value.inp).toBe(999984)
  })

  it('should calc current price without fees USDC -> HONEY', () => {
    const value = pools[2].calcCurrentPriceWithoutFee(false)
    expect(value).toBe(9.99484e-13)
  })

  it('should calc current price without fees HONEY -> USDC', () => {
    const value = pools[2].calcCurrentPriceWithoutFee(true)
    expect(value).toBe(1000515448767.3232)
  })
})

describe('BalV2ComposableStablePool with rates', () => {
  let pools: ComposableStableRPool[]

  beforeEach(() => {
    // Block: mainnet 2735446
    pools = createBalV2ComposableStableRPoolsForMultiPool(
      '0x4Be03f781C497A489E3cB0287833452cA9B9E80B',
      tokens2.map(({ symbol, address, decimals }) =>
        tokenBase(symbol, address as Address, decimals),
      ),
      '0x258d8933b625566fbe057874121783a2808adafa0000000000000000000000c1',
      0.0001 * 1e18,
      [
        2596148429267393783874063591271828n,
        106345292745409849554n,
        94645408642957118824n,
      ],
      1000n,
      0n,
      0n,
      0n,
      1500000n,
      [1000000000000000000n, 1000000000000000000n, 1004355993350117985n],
    )
  })

  it(`should calc out by in WETH -> beraETH`, () => {
    const value = pools[2].calcOutByIn(2330000000000000, true)

    expect(value.out).toBe(2319488218481643)
  })
  it(`should calc out by in beraETH -> WETH`, () => {
    const value = pools[2].calcOutByIn(2330000000000000, false)

    expect(value.out).toBe(2340091258136409)
  })

  it('should calc out by in real WETH -> beraETH', () => {
    const value = pools[2].calcOutByInReal(2330000000000000, true)

    expect(value).toBe(2319488218481643)
  })

  it('should calc out by in real beraETH -> WETH', () => {
    const value = pools[2].calcOutByInReal(2330000000000000, false)
    expect(value).toBe(2340091258136409)
  })

  it('should calc in by out WETH -> beraETH', () => {
    const value = pools[2].calcInByOut(2330000000000000, true)

    expect(value.inp).toBe(2340559420448640)
  })

  it('should calc in by out beraETH -> WETH', () => {
    const value = pools[2].calcInByOut(2330000000000000, false)

    expect(value.inp).toBe(2319952258594707)
  })

  it('should calc current price without fees WETH -> beraETH', () => {
    const value = pools[2].calcCurrentPriceWithoutFee(true)
    expect(value).toBe(0.9955813533911787)
  })

  it('should calc current price without fees beraETH -> WETH', () => {
    const value = pools[2].calcCurrentPriceWithoutFee(false)
    expect(value).toBe(1.0044246846121216)
  })
})

describe('BalV2ComposableStablePool very small', () => {
  let pools: ComposableStableRPool[]

  beforeEach(() => {
    // Block: mainnet 2816999
    pools = createBalV2ComposableStableRPoolsForMultiPool(
      '0x4Be03f781C497A489E3cB0287833452cA9B9E80B',
      tokens3.map(({ symbol, address, decimals }) =>
        tokenBase(symbol, address as Address, decimals),
      ),
      '0x4dd76aa7da1f6e43a5693d901f19c2f48b67875a0000000000000000000000ef',
      0.0001 * 1e18,
      [54805n, 2596148429267410145036088660566749n, 126441525n],
      1000n,
      0n,
      0n,
      0n,
      2500000n,
      [1000000000000000000n, 1000000000000000000n, 1000000000000000000n],
    )
  })

  it(`should calc out by in WBTC -> USDC.e`, () => {
    const value = pools[1].calcOutByIn(4, true)

    expect(value.out).toBe(2654)
  })
})
