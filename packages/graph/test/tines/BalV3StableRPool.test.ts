import { type Address, zeroAddress } from 'viem'
import { beforeEach, describe, expect, it } from 'vitest'
import { routeGasEstimates } from '../../src/router'
import {
  BalV3StablePoolCore,
  BalV3StableRPool,
  type RToken,
} from '../../src/tines/index'
import { isApproximatelyEqual } from './utils'

const tokenBase = (name: string, address: Address, decimals = 18) => ({
  address: address,
  decimals,
  chainId: 998,
  tokenId: '123',
  name: name,
  symbol: name,
})

const error = 1e-5 // accepted tolerance percentage

const realTokens = [
  {
    symbol: 'MC_USDT',
    address: '0x3Bcc0a5a66bB5BdCeEF5dd8a659A4Ec75F3834D8',
    decimals: 18,
  },
  {
    symbol: 'mcUSR',
    address: '0xd3a9CB7312B9c29113290758F5AdFe12304cd16A',
    decimals: 18,
  },
]

function createBalV3StableRPoolsForTest(
  vault: Address,
  poolAddress: Address,
  tokens: RToken[],
  fee: bigint,
  reserves: bigint[],
  ampPrecision: bigint,
  startAmplificationValue: bigint,
  endAmplificationValue: bigint,
  startAmplificationChangeTime: bigint,
  endAmplificationChangeTime: bigint,
  tokenRates: bigint[],
) {
  const core = new BalV3StablePoolCore({
    vault,
    aggregatorRouter: zeroAddress, // we don't need it for tests
    poolAddress,
    tokens,
    fee,
    reserves,
    ampPrecision,
    startAmplificationValue,
    endAmplificationValue,
    startAmplificationChangeTime,
    endAmplificationChangeTime,
    tokenRates,
    tokenRatesProviders: [],
  })

  const pools: BalV3StableRPool[] = []
  for (let i = 0; i < tokens.length; ++i) {
    for (let j = i + 1; j < tokens.length; ++j) {
      pools.push(
        new BalV3StableRPool(
          core,
          i,
          j,
          routeGasEstimates.BALANCER_V3_STABLE_SWAP,
          routeGasEstimates.BALANCER_V3_STABLE_SWAP,
        ),
      )
    }
  }
  return pools
}

describe('BalV3StablePool - Hyperliquid Real Data', () => {
  let pools: BalV3StableRPool[]
  let core: BalV3StablePoolCore

  beforeEach(() => {
    // Real data from Hyperliquid block 10880549
    // Pool: 0x8207C7541ce31B38dBD46890f2A832cF1EF7C512
    pools = createBalV3StableRPoolsForTest(
      '0xbA1333333333a1BA1108E8412f11850A5C319bA9', // vault
      '0x8207C7541ce31B38dBD46890f2A832cF1EF7C512', // pool
      realTokens.map(({ symbol, address, decimals }) =>
        tokenBase(symbol, address as Address, decimals),
      ),
      50000000000000n, // 0.005% fee (5e-5 * 1e18 = 50000000000000)
      [
        471651177847362411417874n, // MC_USDT balance (scaled 18 decimals)
        479762685670131290720369n, // mcUSR balance (scaled 18 decimals)
      ],
      1000n, // amp precision
      500000n, // start amp value
      500000n, // end amp value
      1744743900n, // start time (both are the same, indicating no ongoing update)
      1744743900n, // end time
      [
        1003057861911289204n, // MC_USDT token rate
        1003595942489546184n, // mcUSR token rate
      ],
    )

    core = pools[0].core
  })

  it('should have correct pool setup', () => {
    expect(pools.length).toBe(1)
    expect(core.tokens.length).toBe(2)
    expect(core.tokens[0].symbol).toBe('MC_USDT')
    expect(core.tokens[1].symbol).toBe('mcUSR')
    expect(core.fee).toBe(50000000000000n)
    expect(core.ampPrecision).toBe(1000n)
  })

  it('should calculate correct amplification parameter', () => {
    const amp = core.getAmplificationParameter()
    expect(amp).toBe(500000n)
  })

  it('should calculate stable swap invariant', () => {
    const scaledBalances = core.getScaledBalances()
    expect(scaledBalances.length).toBe(2)
    expect(scaledBalances[0]).toBeGreaterThan(0n)
    expect(scaledBalances[1]).toBeGreaterThan(0n)

    const invariant = core.calculateInvariant(scaledBalances)
    expect(invariant).toBeGreaterThan(0n)

    const expectedRange = scaledBalances[0] + scaledBalances[1]
    expect(invariant).toBeGreaterThan(expectedRange / 2n)
    expect(invariant).toBeLessThan(expectedRange * 2n)
  })

  it('should calculate price without fee MC_USDT -> mcUSR', () => {
    const price = core.calcCurrentPriceWithoutFee(0, 1)

    expect(price).toBe(0.9994989356678873)
  })

  it('should calculate price without fee mcUSR -> MC_USDT', () => {
    const price = core.calcCurrentPriceWithoutFee(1, 0)

    expect(price).toBe(1.0005013071236166)
  })

  it('should calculate exact in swap MC_USDT -> mcUSR', () => {
    const amountIn = 1e18
    const result = pools[0].calcOutByIn(amountIn, true)

    expect(result.gasSpent).toBe(routeGasEstimates.BALANCER_V3_STABLE_SWAP)
    expect(isApproximatelyEqual(result.out, 999447890446473508n, error)).toBe(
      true,
    )
  })

  it('should calculate exact in swap mcUSR -> MC_USDT', () => {
    const amountIn = 1e18 // 1 mcUSR (18 decimals)
    const result = pools[0].calcOutByIn(amountIn, false)

    expect(result.gasSpent).toBe(routeGasEstimates.BALANCER_V3_STABLE_SWAP)
    expect(isApproximatelyEqual(result.out, 1000452353380080597n, error)).toBe(
      true,
    )
  })

  it('should calculate exact out swap MC_USDT -> mcUSR', () => {
    const amountOut = Number(1000452353380080597n) // Want 1 mcUSR out
    const result = pools[0].calcInByOut(amountOut, false)

    expect(result.gasSpent).toBe(routeGasEstimates.BALANCER_V3_STABLE_SWAP)

    expect(isApproximatelyEqual(result.inp, 999965964952994836n, 1e-4)).toBe(
      true,
    ) // precision a bit low
  })

  it('should calculate exact out swap mcUSR -> MC_USDT', () => {
    const amountOut = Number(999447890446473508n) // Want 1 MC_USDT out
    const result = pools[0].calcInByOut(amountOut, true)

    expect(result.gasSpent).toBe(routeGasEstimates.BALANCER_V3_STABLE_SWAP)
    expect(isApproximatelyEqual(result.inp, 1000034044601116270n, 1e-4)).toBe(
      true,
    ) // precision a bit low
  })
})
