import type { Address, Hex } from 'viem'
import { beforeEach, describe, expect, it } from 'vitest'
import { routeGasEstimates } from '../../src/router'
import {
  ComposableStablePoolCore,
  ComposableStableRPool,
  Graph,
  type RToken,
  WeightedPoolCore,
  WeightedRPool,
} from '../../src/tines'
import { defaultRouterConfig, isApproximatelyEqual } from './utils'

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

function createBalV2WeightedRPoolsForMultiPool(
  vault: Address,
  tokens: RToken[],
  poolId: Hex,
  fee: number,
  reserves: bigint[],
  weights: bigint[],
) {
  const core = new WeightedPoolCore({
    vault,
    tokens,
    poolId,
    fee: BigInt(fee),
    reserves,
    weights,
  })
  const pools: WeightedRPool[] = []
  for (let i = 0; i < tokens.length; ++i)
    for (let j = i + 1; j < tokens.length; ++j)
      pools.push(
        new WeightedRPool(
          core,
          i,
          j,
          routeGasEstimates.BALANCER_V2_WEIGHTED_BUY,
          routeGasEstimates.BALANCER_V2_WEIGHTED_SELL,
        ),
      )
  return pools
}

const tokenBase = (name: string, address: Address, decimals = 18) => ({
  address: address,
  decimals,
  chainId: 80094,
  tokenId: name,
  name: name,
  symbol: name,
})

const composableStablePoolTokens: RToken[] = [
  {
    name: 'HONEY',
    symbol: 'HONEY',
    address: '0x0E4aaF1351de4c0264C5c7056Ef3777b41BD8e03',
    decimals: 18,
  },
  {
    name: 'USDC',
    symbol: 'USDC',
    address: '0xd6D83aF58a19Cd14eF3CF6fe848C9A4d21e5727c',
    decimals: 6,
  },
  {
    name: 'NECT',
    symbol: 'NECT',
    address: '0xf5AFCF50006944d17226978e594D4D25f4f92B40',
    decimals: 18,
  },
  {
    name: 'HONEY | USDC | NECT',
    symbol: 'HONEY | USDC | NECT',
    address: '0xf74a682b45f488df08a77dc6af07364e94e4ed98',
    decimals: 18,
  },
]

const weightedPoolTokens: RToken[] = [
  {
    name: 'BURR',
    symbol: 'BURR',
    address: '0x1Bc1A92fcDf8Df49d6E2B62f62a7ccf665c9d9A7',
    decimals: 18,
  },
  {
    name: 'shSOL',
    symbol: 'shSOL',
    address: '0x3176d5566350a92EB5f0283a4c137746694f03ee',
    decimals: 18,
  },
  {
    name: 'shETH',
    symbol: 'shETH',
    address: '0x3C27c17BF6C2f9e2d1041c8EEFcaBd9c332AfeE3',
    decimals: 18,
  },
  {
    name: 'hTIA',
    symbol: 'hTIA',
    address: '0x3dB20AEfcd234465C981B87Da025711c91aDD2C3',
    decimals: 18,
  },
  {
    name: 'shTIA',
    symbol: 'shTIA',
    address: '0x47256DBb5C91917e87a26B2020899256c4E1f1ad',
    decimals: 18,
  },
  {
    name: 'hSOL',
    symbol: 'hSOL',
    address: '0x482c38Cd33e79A3E3C1CcE792a72d41BaFFFd416',
    decimals: 18,
  },
  {
    name: 'hETH',
    symbol: 'hETH',
    address: '0x501Dbf23C2b004D751496ADC073dA3727c5Fe80f',
    decimals: 18,
  },
]

describe('BalV2Weighted Graph Flow Tests', () => {
  let pools: WeightedRPool[]
  let graph: Graph

  beforeEach(() => {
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
        143000000000000000n,
        142800000000000000n,
        142900000000000000n,
        142800000000000000n,
        142800000000000000n,
        142800000000000000n,
        142900000000000000n,
      ],
    )

    graph = new Graph(
      pools,
      weightedPoolTokens[0],
      weightedPoolTokens[0],
      defaultRouterConfig,
      0,
    )
  })

  it('should handle same edge used twice correctly', () => {
    const burrshSolPool = pools[0]
    const core = burrshSolPool.core

    const edge = graph.edges.find(
      (e) =>
        (e.vert0.token.symbol === 'BURR' && e.vert1.token.symbol === 'shSOL') ||
        (e.vert0.token.symbol === 'shSOL' && e.vert1.token.symbol === 'BURR'),
    )!

    const firstInput = 1e18
    const outAmount1 = burrshSolPool.calcOutByIn(firstInput, true).out
    expect(outAmount1).toBe(7106730498841886)

    edge.vert0.bestIncome = firstInput
    edge.vert1.bestIncome = outAmount1
    edge.direction = true
    edge.amountInPrevious = 0
    edge.amountOutPrevious = 0

    edge.applySwap(edge.vert0)

    expect(edge.amountInPrevious).toBe(firstInput)
    expect(edge.amountOutPrevious).toBe(outAmount1)
    expect(core.currentFlow[0]).toBe(firstInput)
    expect(core.currentFlow[1]).toBe(-outAmount1)

    const totalInput = 1.5e18
    const totalOutput = burrshSolPool.calcOutByIn(totalInput, true).out

    edge.vert0.bestIncome = 0.5e18
    edge.vert1.bestIncome = totalOutput - outAmount1

    edge.applySwap(edge.vert0)

    expect(edge.amountInPrevious).toBe(totalInput)
    expect(edge.amountOutPrevious).toBe(totalOutput)
    expect(core.currentFlow[0]).toBe(totalInput)
    expect(core.currentFlow[1]).toBe(-totalOutput)
  })

  it('should update reserves correctly during multiroute BURR->shSOL->shETH', () => {
    const burrShSolPool = pools[0]
    const shSolShEthPool = pools[6]

    const weigthedPoolCore = burrShSolPool.core

    const burrShSolEdge = graph.edges.find(
      (e) =>
        (e.vert1.token.symbol === 'BURR' && e.vert0.token.symbol === 'shSOL') ||
        (e.vert0.token.symbol === 'BURR' && e.vert1.token.symbol === 'shSOL'),
    )!

    const firstInput = 1e18
    const outAmount1 = burrShSolPool.calcOutByIn(firstInput, true).out
    expect(outAmount1).toBe(7106730498841886)
    burrShSolEdge.vert0.bestIncome = firstInput
    burrShSolEdge.vert1.bestIncome = outAmount1
    burrShSolEdge.direction = true
    burrShSolEdge.amountInPrevious = 0
    burrShSolEdge.amountOutPrevious = 0
    burrShSolEdge.applySwap(burrShSolEdge.vert0)
    expect(burrShSolEdge.amountInPrevious).toBe(firstInput)
    expect(burrShSolEdge.amountOutPrevious).toBe(outAmount1)
    expect(weigthedPoolCore.currentFlow[0]).toBe(firstInput)
    expect(weigthedPoolCore.currentFlow[1]).toBe(-outAmount1)
    expect(weigthedPoolCore.currentFlow[2]).toBe(0)

    const shSolshEthEdge = graph.edges.find(
      (e) =>
        (e.vert1.token.symbol === 'shSOL' &&
          e.vert0.token.symbol === 'shETH') ||
        (e.vert0.token.symbol === 'shSOL' && e.vert1.token.symbol === 'shETH'),
    )!

    const secondInput = outAmount1
    const outAmount2 = shSolShEthPool.calcOutByIn(secondInput, true).out

    shSolshEthEdge.vert0.bestIncome = secondInput
    shSolshEthEdge.vert1.bestIncome = outAmount2
    shSolshEthEdge.direction = true
    shSolshEthEdge.amountInPrevious = 0
    shSolshEthEdge.amountOutPrevious = 0
    expect(outAmount2).toBe(385278992809498)
    shSolshEthEdge.applySwap(shSolshEthEdge.vert0)
    // // Check final state
    expect(weigthedPoolCore.currentFlow[0]).toBe(1e18)
    expect(weigthedPoolCore.currentFlow[1]).toBe(0)
    expect(weigthedPoolCore.currentFlow[2]).toBe(-outAmount2)
  })
})

describe('BalV2ComposableStable Graph Flow Tests', () => {
  let pools: ComposableStableRPool[]
  let initialReserves: bigint[]
  let graph: Graph

  beforeEach(() => {
    initialReserves = [
      10000000000000000000000n,
      9998402392n,
      10001599209148275320031n,
      1n, // doesn't matter in this scenario
    ]

    pools = createBalV2ComposableStableRPoolsForMultiPool(
      '0xFDb2925aE2d3E2eacFE927611305e5e56AA5f832',
      composableStablePoolTokens.map(({ symbol, address, decimals }) =>
        tokenBase(symbol, address as Address, decimals),
      ),
      '0xf74a682b45f488df08a77dc6af07364e94e4ed98000000000000000000000005',
      0.001 * 1e18,
      initialReserves,
      1000n,
      0n,
      0n,
      0n,
      200000n,
      Array.from({ length: composableStablePoolTokens.length }, () =>
        BigInt(1e18),
      ),
    )

    graph = new Graph(
      pools,
      composableStablePoolTokens[0],
      composableStablePoolTokens[0],
      defaultRouterConfig,
      0,
    )
  })

  it('should handle same edge used twice correctly', () => {
    const honeyUsdcPool = pools[0]
    const core = honeyUsdcPool.core

    const edge = graph.edges.find(
      (e) =>
        (e.vert0.token.symbol === 'HONEY' && e.vert1.token.symbol === 'USDC') ||
        (e.vert0.token.symbol === 'USDC' && e.vert1.token.symbol === 'HONEY'),
    )!

    const firstInput = 1e18
    const outAmount1 = honeyUsdcPool.calcOutByIn(firstInput, true).out
    expect(outAmount1).toBe(998998)

    edge.vert0.bestIncome = firstInput
    edge.vert1.bestIncome = outAmount1
    edge.direction = true
    edge.amountInPrevious = 0
    edge.amountOutPrevious = 0

    edge.applySwap(edge.vert0)

    expect(edge.amountInPrevious).toBe(firstInput)
    expect(edge.amountOutPrevious).toBe(outAmount1)
    expect(core.currentFlow[0]).toBe(firstInput)
    expect(core.currentFlow[1]).toBe(-outAmount1)

    const totalInput = 1.5e18
    const totalOutput = honeyUsdcPool.calcOutByIn(totalInput, true).out

    edge.vert0.bestIncome = 0.5e18
    edge.vert1.bestIncome = totalOutput - outAmount1

    edge.applySwap(edge.vert0)

    expect(edge.amountInPrevious).toBe(totalInput)
    expect(edge.amountOutPrevious).toBe(totalOutput)
    expect(core.currentFlow[0]).toBe(totalInput)
    expect(core.currentFlow[1]).toBe(-totalOutput)
  })

  it('should update reserves correctly during multiroute HONEY->USDC->NECT', () => {
    const honeyUsdcPool = pools[0]
    const usdcNectPool = pools[3]

    const honeyUsdcNectCore = honeyUsdcPool.core

    const honeyUsdcEdge = graph.edges.find(
      (e) =>
        (e.vert1.token.symbol === 'HONEY' && e.vert0.token.symbol === 'USDC') ||
        (e.vert0.token.symbol === 'HONEY' && e.vert1.token.symbol === 'USDC'),
    )!

    const firstInput = 1e18
    const outAmount1 = honeyUsdcPool.calcOutByIn(firstInput, true).out
    expect(outAmount1).toBe(998998)

    honeyUsdcEdge.vert0.bestIncome = firstInput
    honeyUsdcEdge.vert1.bestIncome = outAmount1
    honeyUsdcEdge.direction = true
    honeyUsdcEdge.amountInPrevious = 0
    honeyUsdcEdge.amountOutPrevious = 0

    honeyUsdcEdge.applySwap(honeyUsdcEdge.vert0)

    expect(honeyUsdcEdge.amountInPrevious).toBe(firstInput)
    expect(honeyUsdcEdge.amountOutPrevious).toBe(outAmount1)
    expect(honeyUsdcNectCore.currentFlow[0]).toBe(firstInput)
    expect(honeyUsdcNectCore.currentFlow[1]).toBe(-outAmount1)
    expect(honeyUsdcNectCore.currentFlow[2]).toBe(0)

    const usdcNectEdge = graph.edges.find(
      (e) =>
        (e.vert1.token.symbol === 'NECT' && e.vert0.token.symbol === 'USDC') ||
        (e.vert0.token.symbol === 'NECT' && e.vert1.token.symbol === 'USDC'),
    )!

    const secondInput = outAmount1
    const outAmount2 = usdcNectPool.calcOutByIn(secondInput, true).out

    usdcNectEdge.vert0.bestIncome = secondInput
    usdcNectEdge.vert1.bestIncome = outAmount2
    usdcNectEdge.direction = true
    usdcNectEdge.amountInPrevious = 0
    usdcNectEdge.amountOutPrevious = 0

    expect(isApproximatelyEqual(outAmount2, 997999587927802421n, 0.00001)).toBe(
      true,
    )

    usdcNectEdge.applySwap(usdcNectEdge.vert0)
    // // Check final state
    expect(honeyUsdcNectCore.currentFlow[0]).toBe(1e18)
    expect(honeyUsdcNectCore.currentFlow[1]).toBe(0)
    expect(honeyUsdcNectCore.currentFlow[2]).toBe(-outAmount2)
  })
})
