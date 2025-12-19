import { logger } from '@oogabooga/core/logger'
import invariant from 'tiny-invariant'
import { type Address, bytesToHex, hexToBytes } from 'viem'
import type { ChainId } from '../chain/index.js'
import { isSupportedBrownFiChainid } from '../config/brownFi.js'
import {
  type BrownFiV2ChainId,
  isSupportedBrownFiV2Chainid,
} from '../config/brownFiV2.js'
import type {
  CurveStableSupportedChainIds,
  CurveV2SupportedChainIds,
  LiquidCoreChainId,
  NablaSupportedChainIds,
  ValantisV2ChainId,
} from '../config/index.js'
import { Token } from '../currency/index.js'
import {
  BinReadStream,
  BinWriteStream,
} from '../serializer/BinarySerialization.js'
import {
  BalV3StablePoolCore,
  BalV3WeightedPoolCore,
} from '../tines/balv3/index.js'
import { CurveV2RPool } from '../tines/curve/CurveV2RPool.js'
import {
  BalV2FXPoolCore,
  BeradromeRedeemRPool,
  BeradromeRPool,
  BerpRPool,
  BexCrocSwapRPool,
  type BinMap,
  BlueberryRPool,
  BoringVaultRPool,
  BridgeUnlimited,
  BrownFiRPool,
  BrownFiV2RPool,
  type BurveBalances,
  type CLTick,
  type ClosureConstructorParams,
  ComposableStablePoolCore,
  ConstantProductRPool,
  type CurveAssetType,
  CurveStablePoolCore,
  DecimalAdjustor,
  ERC4626RPool,
  type ERC4626SupportedDirection,
  HoneySwapRPool,
  HoneySwapRPoolV2,
  HyperBeatUSDTVaultRPool,
  HyperBrickRPool,
  IBeraRPool,
  IzumiPool,
  isValidPoolIdx,
  KhypeRPool,
  LHypeRPool,
  type LimitOrder,
  type LiquidCoreQuote,
  LiquidCoreRPool,
  MultiPool,
  NablaPoolCore,
  type NablaPoolState,
  ObricRPool,
  OrigamiV2RPool,
  PandaRPool,
  PendleMarketRPool,
  PendleSYRPool,
  type RToken,
  StablePairRPool,
  StHypeRPool,
  UniV3DirectionalFeesPool,
  UniV3Pool,
  ValantisKHypeRPool,
  ValantisPoolType,
  type ValantisRPoolType,
  ValantisSTHypeRPool,
  type VaultMetadata,
  WeBeraRPool,
  WeightedPoolCore,
  WoofiPoolCore,
  YBERAPool,
} from '../tines/index.js'
import { MarginalRPool } from '../tines/MarginalPool.js'
import { MultiTokenRPool } from '../tines/MultiTokenRPool.js'
import { OpenStateRPool } from '../tines/osBGT/OpenStateRPool.js'
import { PBERARPool } from '../tines/pBera'
import type { WOOFiTokenState } from '../tines/woofi/types.js'
import { SplitByteStream } from './ByteStreamSplitter.js'
import type { ChainLiquidityProviders } from './liquidity-providers/index.js'
import type { BalancerV2SupportedChainIds } from './pool-codes/balancerV2/index.js'
import { BalancerV3WeightedPoolCode } from './pool-codes/balancerV3/BalancerV3WeighredPoolCode.js'
import {
  BalancerV2ComposableStablePoolCode,
  BalancerV2WeightedPoolCode,
  BalancerV3StablePoolCode,
  BalV2FxPoolPoolCode,
  BeradromePoolCode,
  BeradromeRedeemPoolCode,
  BerpPoolCode,
  BexCrocSwapPoolCode,
  BlueberryPoolCode,
  BoringVaultPoolCode,
  BrownFiPoolCode,
  BrownFiV2PoolCode,
  BurvePoolCode,
  ConstantProductPoolCode,
  CurveStablePoolCode,
  CurveV2PoolCode,
  ERC4626PoolCode,
  HoneySwapPoolCode,
  HoneySwapPoolCodeV2,
  HyperBeatStablePoolCode,
  HyperBrickPoolCode,
  IBeraPoolCode,
  IzumiPoolCode,
  KHypePoolCode,
  LHypePoolCode,
  LiquidCorePoolCode,
  MarginalPoolCode,
  NablaPoolCode,
  NativeWrapBridgePoolCode,
  ObricPoolCode,
  OrigamiV2PoolCode,
  PandaPoolCode,
  PberaPoolCode,
  PendleMarketPoolCode,
  PendleSYPoolCode,
  type PoolCode,
  STHypePoolCode,
  UniV3PoolCode,
  ValantisPoolCode,
  VelodromePoolCode,
  WeBeraPoolCode,
  WooFiPoolCode,
  YBeraPoolCode,
} from './pool-codes/index.js'
import { OpenStatePoolCode } from './pool-codes/OpenStatePool.js'
import { UniV3DirectionalFeesPoolCode } from './pool-codes/UniV3Pool.js'

export enum PoolTypeIndex {
  Bridge = 0,
  Classic = 1,
  Concentrated = 2,
  ConcentratedDirectionalFees = 3,
  Izumi = 4,
  Beradrome = 5,
  BeradromeRedeem = 6,
  Bex = 7,
  BalancerV2ComposableStable = 94,
  BalancerV2Weighted = 92,
  BalancerV2Fx = 93,
  HoneySwap = 11,
  Berp = 12,
  Marginal = 14,
  WeBera = 15,
  Panda = 16,
  HoneySwapV2 = 17,
  OrigamiV2 = 19,
  PendleSY = 20,
  IBera = 22,
  PendleMarket = 21,
  OpenState = 23,
  Obric = 24,
  BrownFi = 25,
  YBera = 26,
  Nabla = 27,
  Valantis = 29,
  Velodrome = 30,
  CurveStable = 31,
  WooFi = 32,
  CurveV2 = 33,
  BrownFiV2 = 34,
  KHype = 36,
  ERC4626 = 37,
  STHype = 38,
  HyperBeatStable = 39,
  HyperBrick = 40,
  BalancerV3Stable = 42,
  Burve = 43,
  LHype = 44,
  Blueberry = 45,
  BoringVault = 46,
  PBera = 47,
  BalancerV3Weighted = 48,
  LiquidCore = 49,
}

const FEE_FRACTIONS = 10_000_000
const SMALL_FEE_FRACTION = 10_000

// Serialization of constructor params
export function serializePoolsBinary(
  pools: PoolCode[],
  blockNumber: number,
  gasPrice: number,
  extraData?: unknown,
): Uint8Array {
  const stream = new BinWriteStream()
  stream.str16(JSON.stringify(extraData ?? {}))
  stream.uint64(blockNumber)
  stream.uint64(gasPrice)
  stream.float64(Number(pools[0]?.pool.token0.chainId ?? 0))
  const tokenMap = new Map<string, RToken>()
  const cores = new Set<string>()
  pools.forEach(({ pool: p }) => {
    if (p instanceof MultiTokenRPool) {
      if (cores.has(p.getMultiTokenPoolUniqueID())) return
      cores.add(p.getMultiTokenPoolUniqueID())
      for (const token of p.getAllTokens()) {
        tokenMap.set(token.address, token)
      }

      return
    }

    tokenMap.set(p.token0.address, p.token0)
    tokenMap.set(p.token1.address, p.token1)
  })

  cores.clear() // clear for serialization purposes

  stream.uint24(tokenMap.size)
  Array.from(tokenMap.values()).forEach((t) => {
    stream.address(t.address)
    const pos = stream.reserveUint16()
    stream.str16(t.name)
    stream.str16(t.symbol)
    stream.uint8(t.decimals)
    stream.setLengthUint16(pos)
  })
  const tokenIndex = new Map<string, number>(
    Array.from(tokenMap.entries()).map((a, i) => [a[0], i]),
  )

  const getValidTokenIndex = (tokenAddress: string): number => {
    const index = tokenIndex.get(tokenAddress)
    invariant(
      index !== undefined,
      `Serialization error: token has not been found ${tokenAddress}`,
    )

    return index
  }

  const nonVirtualPools = new Set<string>()

  pools.forEach(({ pool }) => {
    if (pool instanceof MultiTokenRPool) {
      nonVirtualPools.add(pool.getMultiTokenPoolUniqueID())
      return
    }

    nonVirtualPools.add(pool.uniqueID())
  })

  stream.uint24(nonVirtualPools.size)
  pools.forEach((pc) => {
    try {
      if (pc instanceof ConstantProductPoolCode) {
        const p = pc.pool as ConstantProductRPool
        const liquidityProvider = pc.liquidityProvider
        p.serialize({ stream, tokenIndex, liquidityProvider })
      } else if (pc instanceof BrownFiPoolCode) {
        const p = pc.pool as BrownFiRPool
        stream.str16(pc.liquidityProvider)
        stream.uint8(PoolTypeIndex.BrownFi)
        stream.uint24(p.chainId)
        stream.address(p.router)
        stream.address(p.address)
        stream.uint24(getValidTokenIndex(p.token0.address))
        stream.uint24(getValidTokenIndex(p.token1.address))
        stream.bigUInt(p.reserve0, p.address, 'res0')
        stream.bigUInt(p.reserve1, p.address, 'res1')
        stream.bigUInt(p.kappa, p.address, 'kappa')
        stream.uint24(Math.floor(p.fee * 1000))
        stream.uint64(Number(p.baseOraclePrice))
        stream.uint64(Number(p.quoteOraclePrice))
        stream.uint8(Number(p.decimalShift))
        stream.uint8(Number(p.qti))

        const input = p.updateFeeData[0]!
        const [chunks, originalLength] = SplitByteStream.splitBytes(input)
        stream.uint24(chunks.length)
        stream.uint24(originalLength)

        for (const chunk of chunks) {
          stream.bytes32(bytesToHex(chunk))
        }
      } else if (pc instanceof BrownFiV2PoolCode) {
        const p = pc.pool as BrownFiV2RPool
        stream.str16(pc.liquidityProvider)
        stream.uint8(PoolTypeIndex.BrownFiV2)
        stream.uint24(p.chainId)
        stream.address(p.router)
        stream.address(p.address)
        stream.uint24(getValidTokenIndex(p.token0.address))
        stream.uint24(getValidTokenIndex(p.token1.address))
        stream.bigUInt(p.reserve0, p.address, 'res0')
        stream.bigUInt(p.reserve1, p.address, 'res1')
        stream.bigUInt(p.price0, p.address, 'price0')
        stream.bigUInt(p.price1, p.address, 'price1')
        stream.bigUInt(p.kappa, p.address, 'kappa')
        stream.bigUInt(p.lambda, p.address, 'lambda')
        stream.uint24(Number(p.rawFee))

        const [chunks, originalLength] = SplitByteStream.splitBytes(
          p.updateFeeData,
        )
        stream.uint24(chunks.length)
        stream.uint24(originalLength)

        for (const chunk of chunks) {
          stream.bytes32(bytesToHex(chunk))
        }
      } else if (pc instanceof UniV3DirectionalFeesPoolCode) {
        // Must come before UniV3PoolCode because of inheritance
        const p = pc.pool as UniV3DirectionalFeesPool
        stream.str16(pc.liquidityProvider)
        stream.uint8(PoolTypeIndex.ConcentratedDirectionalFees)
        stream.address(p.address)
        stream.uint24(getValidTokenIndex(p.token0.address))
        stream.uint24(getValidTokenIndex(p.token1.address))
        stream.uint24(Math.floor(p.buyFee * FEE_FRACTIONS))
        stream.uint24(Math.floor(p.sellFee * FEE_FRACTIONS))
        stream.bigUInt(p.reserve0, p.address, 'res0')
        stream.bigUInt(p.reserve1, p.address, 'res1')
        //stream.uint32(p.tick) nearestTick instead of it
        stream.uint24(p.nearestTick)
        stream.bigUInt(p.liquidity, p.address, 'liquidity')
        stream.bigUInt(p.sqrtPriceX96, p.address, 'price')
        stream.uint24(p.ticks.length)
        p.ticks.forEach((t) => {
          stream.int24(t.index)
          stream.bigInt(t.DLiquidity)
        })
        stream.uint24(p.swapGasCostBuy)
        stream.uint24(p.swapGasCostSell)
      } else if (pc instanceof UniV3PoolCode) {
        const p = pc.pool as UniV3Pool
        stream.str16(pc.liquidityProvider)
        stream.uint8(PoolTypeIndex.Concentrated)
        stream.address(p.address)
        stream.uint24(getValidTokenIndex(p.token0.address))
        stream.uint24(getValidTokenIndex(p.token1.address))
        stream.uint24(Math.floor(p.fee * FEE_FRACTIONS)) // can be optimized - usually 0.003
        stream.bigUInt(p.reserve0, p.address, 'res0')
        stream.bigUInt(p.reserve1, p.address, 'res1')
        //stream.uint32(p.tick) nearestTick instead of it
        stream.uint24(p.nearestTick)
        stream.bigUInt(p.liquidity, p.address, 'liquidity')
        stream.bigUInt(p.sqrtPriceX96, p.address, 'price')
        stream.uint24(p.ticks.length)
        p.ticks.forEach((t) => {
          stream.int24(t.index)
          stream.bigInt(t.DLiquidity)
        })
        stream.uint24(p.swapGasCostBuy)
        stream.uint24(p.swapGasCostSell)
        stream.uint24(p.stepGasCost)
      } else if (pc instanceof NativeWrapBridgePoolCode) {
        const p = pc.pool as BridgeUnlimited
        // Native wrappers for example
        stream.str16(pc.liquidityProvider)
        stream.uint8(PoolTypeIndex.Bridge)
        stream.address(p.address)
        stream.uint24(getValidTokenIndex(p.token0.address))
        stream.uint24(getValidTokenIndex(p.token1.address))
        stream.uint24(Math.floor(p.fee * FEE_FRACTIONS)) // can be optimized - usually 0.003
      } else if (pc instanceof IzumiPoolCode) {
        const p = pc.pool as IzumiPool
        stream.str16(pc.liquidityProvider)
        stream.uint8(PoolTypeIndex.Izumi)
        stream.address(p.address)
        stream.uint24(getValidTokenIndex(p.token0.address))
        stream.uint24(getValidTokenIndex(p.token1.address))
        stream.uint24(p.fee) // can be optimized - usually [0.003, 0.001, 0.0005]
        stream.bigUInt(p.reserve0, p.address, 'res0')
        stream.bigUInt(p.reserve1, p.address, 'res1')
        stream.int24(p.nearestPoint)
        stream.bigUInt(p.liquidity, p.address, 'liquidity')
        stream.bigUInt(p.liquidityX, p.address, 'liquidityX')
        stream.bigUInt(p.sqrtPriceX96, p.address, 'price')
        stream.uint24(p.points.length)
        p.points.forEach((t) => {
          stream.int24(t.index)
          stream.bigInt(t.DLiquidity)
        })
        stream.uint24(p.pointDelta)
        stream.uint24(p.limitOrdersX.length)
        p.limitOrdersX.forEach((t) => {
          stream.int24(t.index)
          stream.bigInt(t.sellingToken)
        })
        stream.uint24(p.limitOrdersY.length)
        p.limitOrdersY.forEach((t) => {
          stream.int24(t.index)
          stream.bigInt(t.sellingToken)
        })
      } else if (pc instanceof BeradromePoolCode) {
        const p = pc.pool as BeradromeRPool
        stream.str16(pc.liquidityProvider)
        stream.uint8(PoolTypeIndex.Beradrome)
        stream.address(p.address)
        stream.uint24(getValidTokenIndex(p.token0.address))
        stream.uint24(getValidTokenIndex(p.token1.address))
        stream.bigUInt(p.reserve0, p.address, 'res0')
        stream.bigUInt(p.reserve1, p.address, 'res1')
        stream.bigUInt(p.virtualReserve0, p.address, 'vres0')
      } else if (pc instanceof BeradromeRedeemPoolCode) {
        const p = pc.pool as BeradromeRedeemRPool
        stream.str16(pc.liquidityProvider)
        stream.uint8(PoolTypeIndex.BeradromeRedeem)
        stream.address(p.address)
        stream.uint24(getValidTokenIndex(p.token0.address))
        stream.uint24(getValidTokenIndex(p.token1.address))
        stream.bigUInt(p.reserve0, p.address, 'frRes0')
      } else if (pc instanceof BexCrocSwapPoolCode) {
        const p = pc.pool
        stream.str16(pc.liquidityProvider)
        stream.uint8(PoolTypeIndex.Bex)
        stream.address(p.address)
        stream.uint24(getValidTokenIndex(p.token0.address))
        stream.uint24(getValidTokenIndex(p.token1.address))
        stream.bigUInt(p.reserve0, p.address, 'res0')
        stream.bigUInt(p.reserve1, p.address, 'res1')
        stream.uint16(p.poolIdx)
        stream.address(p.beraCrocMultiSwap)
      } else if (pc instanceof BerpPoolCode) {
        const p = pc.pool
        stream.str16(pc.liquidityProvider)
        stream.uint8(PoolTypeIndex.Berp)
        stream.address(p.address)
        stream.uint24(getValidTokenIndex(p.token0.address))
        stream.uint24(getValidTokenIndex(p.token1.address))
        stream.bigUInt(p.reserve1, p.address, 'res1')
        stream.bigUInt(p.shareToAssetsPrice, p.address, 'shareToAssetsPrice')
      } else if (pc instanceof HoneySwapPoolCode) {
        const p = pc.pool
        stream.str16(pc.liquidityProvider)
        stream.uint8(PoolTypeIndex.HoneySwap)
        stream.address(p.address)
        stream.uint24(getValidTokenIndex(p.token0.address))
        stream.uint24(getValidTokenIndex(p.token1.address))
        stream.uint24(Math.floor(p.fee * FEE_FRACTIONS)) // can be optimized - usually 0.003
        stream.bigUInt(p.reserve0)
      } else if (pc instanceof HoneySwapPoolCodeV2) {
        const p = pc.pool
        stream.str16(pc.liquidityProvider)
        stream.uint8(PoolTypeIndex.HoneySwapV2)
        stream.address(p.address)
        stream.uint24(getValidTokenIndex(p.token0.address))
        stream.uint24(getValidTokenIndex(p.token1.address))
        stream.uint24(Math.floor(p.mintFee * FEE_FRACTIONS)) // can be optimized - usually 0.003
        stream.uint24(Math.floor(p.redeemFee * FEE_FRACTIONS)) // can be optimized - usually 0.003
        stream.bigUInt(p.reserve0)
        stream.uint8(p.isBasketModeMint ? 1 : 0)
        stream.uint8(p.isBasketModeRedeem ? 1 : 0)
        stream.uint8(p.cappedGlobalMint ? 1 : 0)
        stream.uint8(p.cappedGlobalRedeem ? 1 : 0)
        stream.uint8(p.cappedRelative ? 1 : 0)
        stream.bigUInt(p.totalShares)
        stream.bigUInt(p.totalAssets)
        stream.bigUInt(p.vaultShares)
        stream.bigUInt(p.vaultTotalAssets)
        stream.bigUInt(p.polFeeCollectorFeeRate)
        stream.bigUInt(p.collectedAssetFeesShares)

        const obj = p.assetRelativeCaps

        stream.uint16(Object.keys(obj).length)

        for (const [mapKey, mapping] of Object.entries(obj)) {
          stream.str16(mapKey)
          stream.uint16(Object.keys(mapping).length)

          for (const [key, value] of Object.entries(mapping)) {
            stream.str16(key)
            if (typeof value === 'string') {
              stream.address(value)
            } else stream.bigInt(value)
          }
        }
      } else if (pc instanceof MarginalPoolCode) {
        const p = pc.pool
        stream.str16(pc.liquidityProvider)
        stream.uint8(PoolTypeIndex.Marginal)
        stream.address(p.address)
        stream.uint24(getValidTokenIndex(p.token0.address))
        stream.uint24(getValidTokenIndex(p.token1.address))
        stream.bigUInt(p.liquidity)
        stream.bigUInt(p.sqrtPriceX96)
      } else if (pc instanceof BalancerV2ComposableStablePoolCode) {
        const p = pc.pool

        if (cores.has(p.core.poolId)) return
        cores.add(p.core.poolId)

        stream.str16(pc.liquidityProvider)
        stream.uint8(PoolTypeIndex.BalancerV2ComposableStable)
        stream.address(p.core.vault)
        stream.bytes32(p.core.poolId)
        stream.uint24(p.core.tokens.length)
        p.core.tokens.forEach((t: RToken) => {
          stream.uint24(getValidTokenIndex(t.address))
        })
        stream.bigUInt(p.core.fee)
        stream.uint24(p.core.reserves.length)
        p.core.reserves.forEach((r) => {
          stream.bigUInt(r)
        })
        stream.bigUInt(p.core.ampPrecision)
        stream.bigUInt(p.core.startAmplificationValue)
        stream.bigUInt(p.core.endAmplificationValue)
        stream.bigUInt(p.core.startAmplificationChangeTime)
        stream.bigUInt(p.core.endAmplificationChangeTime)
        stream.uint24(p.core.tokenRatesCache.length)
        p.core.tokenRatesCache.forEach((r) => {
          stream.bigUInt(r)
        })

        invariant(
          p.core.invariantCache,
          `Invariant cache is missing ${p.core.invariantCache}`,
        )

        stream.bigInt(p.core.invariantCache)
      } else if (pc instanceof BalV2FxPoolPoolCode) {
        const p = pc.pool

        if (cores.has(p.core.poolId)) return
        cores.add(p.core.poolId)

        stream.str16(pc.liquidityProvider)
        stream.uint8(PoolTypeIndex.BalancerV2Fx)
        stream.address(p.core.vault)
        stream.bytes32(p.core.poolId)
        stream.uint24(p.core.tokens.length)
        p.core.tokens.forEach((t) => {
          stream.uint24(getValidTokenIndex(t.address))
        })
        stream.bigUInt(p.core.fee)
        stream.uint24(p.core.reserves.length)
        p.core.reserves.forEach((r) => {
          stream.bigUInt(r)
        })

        stream.bigUInt(p.core.alpha)
        stream.bigUInt(p.core.beta)
        stream.bigUInt(p.core.lambda)
        stream.bigUInt(p.core.delta)
        stream.bigUInt(p.core.epsilon)

        stream.uint24(p.core.tokenFxOracleDecimals.length)
        p.core.tokenFxOracleDecimals.forEach((d) => {
          stream.uint8(d)
        })
        stream.uint24(p.core.tokenLatestFxPrices.length)
        p.core.tokenLatestFxPrices.forEach((p) => {
          stream.bigUInt(p)
        })
      } else if (pc instanceof BalancerV2WeightedPoolCode) {
        const p = pc.pool

        // Only send across one core per pool
        if (cores.has(p.core.poolId)) return
        cores.add(p.core.poolId)

        stream.str16(pc.liquidityProvider)
        stream.uint8(PoolTypeIndex.BalancerV2Weighted)
        stream.address(p.core.vault)
        stream.bytes32(p.core.poolId)
        stream.uint24(p.core.tokens.length)
        p.core.tokens.forEach((t) => {
          stream.uint24(getValidTokenIndex(t.address))
        })
        stream.bigUInt(p.core.fee)
        stream.uint24(p.core.reserves.length)
        p.core.reserves.forEach((r) => {
          stream.bigUInt(r)
        })
        stream.uint24(p.core.weights.length)
        p.core.weights.forEach((r) => {
          stream.bigUInt(r)
        })
      } else if (pc instanceof WeBeraPoolCode) {
        const p = pc.pool
        stream.str16(pc.liquidityProvider)
        stream.uint8(PoolTypeIndex.WeBera)
        stream.uint24(getValidTokenIndex(p.token0.address))
        stream.uint24(getValidTokenIndex(p.token1.address))
        stream.bigUInt(p.reserve0, p.address, 'res0')
        stream.bigUInt(p.reserve1, p.address, 'res1')
      } else if (pc instanceof PandaPoolCode) {
        const p = pc.pool
        stream.str16(pc.liquidityProvider)
        stream.uint8(PoolTypeIndex.Panda)
        stream.address(p.address)
        stream.uint24(getValidTokenIndex(p.token0.address))
        stream.uint24(getValidTokenIndex(p.token1.address))
        stream.bigUInt(p.reserve0, p.address, 'res0')
        stream.bigUInt(p.reserve1, p.address, 'res1')
        stream.uint24(Math.floor(p.buyFee * FEE_FRACTIONS)) // can be optimized - usually 0.003
        stream.uint24(Math.floor(p.sellFee * FEE_FRACTIONS)) // can be optimized - usually 0.003
        stream.bigUInt(p.liquidity)
        stream.bigUInt(p.sqrtPa)
        stream.bigUInt(p.sqrtPb)
        stream.bigUInt(p.minTradeSize)
        stream.bigUInt(p.totalRaise)
      } else if (pc instanceof OrigamiV2PoolCode) {
        const p = pc.pool
        stream.str16(pc.liquidityProvider)
        stream.uint8(PoolTypeIndex.OrigamiV2)
        stream.uint24(getValidTokenIndex(p.token0.address))
        stream.uint24(getValidTokenIndex(p.token1.address))
        stream.bigUInt(p.reserve0, p.address, 'res0')
        stream.bigUInt(p.reserve1, p.address, 'res1')
        stream.uint16(Math.floor(p.withdrawFee * SMALL_FEE_FRACTION)) // can be optimized - usually 0.003
      } else if (pc instanceof PendleSYPoolCode) {
        const p = pc.pool
        stream.str16(pc.liquidityProvider)
        stream.uint8(PoolTypeIndex.PendleSY)
        stream.uint24(getValidTokenIndex(p.token0.address))
        stream.uint24(getValidTokenIndex(p.token1.address))
      } else if (pc instanceof PendleMarketPoolCode) {
        const p = pc.pool
        stream.str16(pc.liquidityProvider)
        stream.uint8(PoolTypeIndex.PendleMarket)
        stream.address(pc.pool.address)
        stream.uint24(getValidTokenIndex(p.token0.address))
        stream.uint24(getValidTokenIndex(p.token1.address))
        stream.bigUInt(pc.pool.marketState.totalPt)
        stream.bigUInt(pc.pool.marketState.totalSy)
        stream.bigInt(pc.pool.marketState.scalarRoot)
        stream.uint32(Number(pc.pool.marketState.expiry))
        stream.bigUInt(pc.pool.marketState.lnFeeRateRoot)
        stream.uint8(pc.pool.marketState.reserveFeePercent)
        stream.bigUInt(pc.pool.marketState.lastLnImpliedRate)
        stream.bigUInt(pc.pool.pyIndex)
        stream.uint32(Number(pc.pool.currTimestamp))
      } else if (pc instanceof OpenStatePoolCode) {
        const p = pc.pool
        stream.str16(pc.liquidityProvider)
        stream.uint8(PoolTypeIndex.OpenState)
        stream.uint24(getValidTokenIndex(p.token0.address))
        stream.uint24(getValidTokenIndex(p.token1.address))
        stream.address(p.address)
        stream.bigUInt(p.reserve0, p.address, 'res0')
        stream.bigUInt(p.reserve1, p.address, 'res1')
        stream.uint16(Math.floor(p.entryFee)) // can be optimized - usually 0.003
        stream.uint16(Math.floor(p.exitFee)) // can be optimized - usually 0.003
        stream.uint8(p.isExtractorFeeExempt ? 1 : 0)
        stream.bigUInt(p.totalShares)
      } else if (pc instanceof IBeraPoolCode) {
        const p = pc.pool
        stream.str16(pc.liquidityProvider)
        stream.uint8(PoolTypeIndex.IBera)
        stream.address(pc.pool.address)
        stream.uint24(getValidTokenIndex(p.token0.address))
        stream.uint24(getValidTokenIndex(p.token1.address))
        stream.bigUInt(p.deposits)
        stream.bigUInt(p.totalSupply)
        stream.bigUInt(p.feeReceivorBalance)
        stream.bigUInt(p.shareholderFees)
        stream.uint64(p.feeShareholders)
      } else if (pc instanceof ObricPoolCode) {
        const p = pc.pool
        stream.str16(pc.liquidityProvider)
        stream.uint8(PoolTypeIndex.Obric)
        stream.address(p.address)
        stream.uint24(getValidTokenIndex(p.token0.address))
        stream.uint24(getValidTokenIndex(p.token1.address))
        stream.bigUInt(p.reserve0, p.address, 'res0')
        stream.bigUInt(p.reserve1, p.address, 'res1')
        stream.bigUInt(p.xK)
        stream.bigUInt(p.k)
        stream.uint24(Number(p.feeMillionth))
        stream.uint32(p.multMaxAge)
        stream.uint32(p.multUpdateTime)
        stream.uint8(p.isLocked ? 1 : 0)
      } else if (pc instanceof YBeraPoolCode) {
        const p = pc.pool
        stream.str16(pc.liquidityProvider)
        stream.uint8(PoolTypeIndex.YBera)
        stream.uint24(getValidTokenIndex(p.token0.address))
        stream.uint24(getValidTokenIndex(p.token1.address))
      } else if (pc instanceof PberaPoolCode) {
        const p = pc.pool
        stream.str16(pc.liquidityProvider)
        stream.uint8(PoolTypeIndex.PBera)
        stream.address(p.address)
        stream.uint24(getValidTokenIndex(p.token0.address))
        stream.uint24(getValidTokenIndex(p.token1.address))
      } else if (pc instanceof NablaPoolCode) {
        const p = pc.pool

        if (cores.has(p.core.router)) return
        cores.add(p.core.router)

        stream.str16(pc.liquidityProvider)
        stream.uint8(PoolTypeIndex.Nabla)

        stream.address(p.core.portal)
        stream.address(p.core.router)
        stream.uint24(p.core.poolStates.length)

        for (const poolState of p.core.poolStates) {
          stream.uint24(getValidTokenIndex(poolState.asset.address))
          stream.address(poolState.pool)
          stream.bigInt(poolState.curveBeta)
          stream.bigInt(poolState.curveC)
          stream.bigUInt(poolState.reserve)
          stream.bigUInt(poolState.reserveWithSlippage)
          stream.bigUInt(poolState.totalLiabilities)
          stream.uint32(poolState.fee)
          stream.uint32(poolState.lpFee)
          stream.bigUInt(poolState.maxCoverageRatioForSwapIn)
          stream.address(poolState.oracle)
          stream.bigUInt(poolState.oraclePrice)
        }
        stream.uint24(p.core.swapGasCost)
      } else if (pc instanceof ValantisPoolCode) {
        stream.str16(pc.liquidityProvider)
        stream.uint8(PoolTypeIndex.Valantis)
        stream.address(pc.pool.cfg.address)
        stream.uint24(getValidTokenIndex(pc.pool.cfg.token0.address))
        stream.uint24(getValidTokenIndex(pc.pool.cfg.token1.address))
        stream.bigUInt(pc.pool.cfg.reserve0, pc.pool.cfg.address, 'res0')
        stream.bigUInt(pc.pool.cfg.reserve1, pc.pool.cfg.address, 'res1')
        stream.bigUInt(
          pc.pool.cfg.amountToken1LendingPool,
          pc.pool.cfg.address,
          'amountToken1LendingPool',
        )
        stream.bigUInt(
          pc.pool.cfg.minThresholdToken1,
          pc.pool.cfg.address,
          'minThresholdToken1',
        )
        stream.bigUInt(
          pc.pool.cfg.maxThresholdToken1,
          pc.pool.cfg.address,
          'maxThresholdToken1',
        )

        stream.uint8(pc.pool.cfg.valantisPoolType)
        switch (pc.pool.cfg.valantisPoolType) {
          case ValantisPoolType.kHype: {
            const cfg = pc.pool.cfg
            stream.bigUInt(cfg.totalStaked, cfg.address, 'totalStaked')
            stream.bigUInt(cfg.totalClaimed, cfg.address, 'totalClaimed')
            stream.bigUInt(cfg.totalSlashing, cfg.address, 'totalSlashing')
            stream.bigUInt(cfg.totalRewards, cfg.address, 'totalRewards')
            stream.bigUInt(cfg.totalSupply, cfg.address, 'totalSupply')
            stream.uint16(cfg.feeStepsBitwise.length)
            for (const fee of cfg.feeStepsBitwise) stream.uint16(Number(fee))
            break
          }
          case ValantisPoolType.stHype: {
            const p = pc.pool
            const cfg = p.cfg

            stream.uint16(cfg.feeStepsBitwise.length)
            for (const fee of cfg.feeStepsBitwise) stream.uint16(Number(fee))
            break
          }
          default: {
            throw new Error(`Invalid Valantis PoolType`)
          }
        }
      } else if (pc instanceof VelodromePoolCode) {
        const p = pc.pool
        stream.str16(pc.liquidityProvider)
        stream.uint8(PoolTypeIndex.Velodrome)
        stream.address(p.address)
        stream.uint24(getValidTokenIndex(p.token0.address))
        stream.uint24(getValidTokenIndex(p.token1.address))
        stream.uint16(Math.floor(p.fee * SMALL_FEE_FRACTION))
        stream.bigUInt(p.reserve0, p.address, 'res0')
        stream.bigUInt(p.reserve1, p.address, 'res1')
        stream.uint8(p instanceof StablePairRPool ? 1 : 0)
        stream.uint24(p.swapGasCostBuy)
        stream.uint24(p.swapGasCostSell)
      } else if (pc instanceof CurveStablePoolCode) {
        const p = pc.pool

        if (cores.has(p.core.poolAddress)) return
        cores.add(p.core.poolAddress)
        stream.str16(pc.liquidityProvider)
        stream.uint8(PoolTypeIndex.CurveStable)
        stream.address(p.core.poolAddress)
        stream.uint24(p.core.tokens.length)
        p.core.tokens.forEach((t) => {
          stream.uint24(getValidTokenIndex(t.address))
        })
        stream.uint24(p.core.reserves.length)
        p.core.reserves.forEach((r) => {
          stream.bigUInt(r)
        })
        stream.uint24(p.core.rateMultipliers.length)
        p.core.rateMultipliers.forEach((r) => {
          stream.bigUInt(r)
        })
        stream.bigUInt(p.core.fee)
        stream.bigUInt(p.core.offpegFeeMultiplier)
        stream.bigUInt(p.core.initialA)
        stream.bigUInt(p.core.futureA)
        stream.bigUInt(p.core.initialATime)
        stream.bigUInt(p.core.futureATime)
        stream.uint24(p.core.poolAssetTypes.length)
        p.core.poolAssetTypes.forEach((t) => {
          stream.uint8(t)
        })
        stream.uint24(p.core.swapGasCostBuy)
        stream.uint24(p.core.swapGasCostSell)
      } else if (pc instanceof WooFiPoolCode) {
        const p = pc.pool

        if (cores.has(p.core.router)) return
        cores.add(p.core.router)

        stream.str16(pc.liquidityProvider)
        stream.uint8(PoolTypeIndex.WooFi)

        stream.address(p.core.portal)
        stream.address(p.core.router)
        stream.address(p.core.quoteToken)
        stream.address(p.core.feeReceiver)
        stream.uint24(p.core.tokenStates.length)

        for (const poolState of p.core.tokenStates) {
          stream.uint24(getValidTokenIndex(poolState.token.address))
          stream.address(poolState.router)
          stream.bigUInt(poolState.price)
          stream.bigUInt(poolState.spread)
          stream.bigUInt(poolState.coeff)
          stream.uint8(poolState.woFeasible ? 1 : 0)
          stream.bigUInt(poolState.reserve)
          stream.bigUInt(poolState.feeRate)
          stream.bigUInt(poolState.maxGamma)
          stream.bigUInt(poolState.maxNotionalSwap)
          stream.bigUInt(poolState.capBal)
        }
      } else if (pc instanceof CurveV2PoolCode) {
        const p = pc.pool as CurveV2RPool
        stream.str16(pc.liquidityProvider)
        stream.uint8(PoolTypeIndex.CurveV2)
        stream.address(p.address)
        stream.uint24(getValidTokenIndex(p.token0.address))
        stream.uint24(getValidTokenIndex(p.token1.address))
        stream.bigUInt(p.reserve0, p.address)
        stream.bigUInt(p.reserve1, p.address)
        stream.bigUInt(p.D, p.address)
        stream.bigUInt(p.priceScale, p.address)
        stream.bigUInt(p.midFee, p.address)
        stream.bigUInt(p.outFee, p.address)
        stream.bigUInt(p.feeGamma, p.address)
        stream.bigUInt(p.initialAGamma, p.address)
        stream.bigUInt(p.futureAGamma, p.address)
        stream.bigUInt(p.initialAGammaTime, p.address)
        stream.bigUInt(p.futureAGammaTime, p.address)
        stream.uint24(p.swapGasCostBuy)
        stream.uint24(p.swapGasCostSell)
      } else if (pc instanceof ERC4626PoolCode) {
        const p = pc.pool
        stream.str16(pc.liquidityProvider)
        stream.uint8(PoolTypeIndex.ERC4626)
        stream.address(p.address)
        stream.uint24(getValidTokenIndex(p.token0.address))
        stream.uint24(getValidTokenIndex(p.token1.address))
        stream.bigUInt(p.reserve0)
        stream.bigUInt(p.reserve1)
        // Unlikely any gas uses beyond uint24
        stream.uint24(p.swapGasCostBuy)
        stream.uint24(p.swapGasCostSell)
        stream.uint8(p.supportedDirection)
      } else if (pc instanceof KHypePoolCode) {
        const p = pc.pool
        stream.str16(pc.liquidityProvider)
        stream.uint8(PoolTypeIndex.KHype)
        stream.address(p.address)
        stream.uint24(getValidTokenIndex(p.token0.address))
        stream.uint24(getValidTokenIndex(p.token1.address))
        stream.bigUInt(p.totalStaked, p.address, 'totalStaked')
        stream.bigUInt(p.tokenSupply, p.address, 'tokenSupply')
        stream.bigUInt(p.totalClaimed, p.address, 'totalClaimed')
        stream.bigUInt(p.minStakeAmount, p.address, 'minStakeAmount')
        stream.bigUInt(p.maxStakeAmount, p.address, 'maxStakeAmount')
        stream.bigUInt(p.totalSlashing, p.address, 'totalSlashing')
        stream.bigUInt(p.totalRewards, p.address, 'totalRewards')
      } else if (pc instanceof LHypePoolCode) {
        const p = pc.pool
        stream.str16(pc.liquidityProvider)
        stream.uint8(PoolTypeIndex.LHype)
        stream.address(p.address)
        stream.uint24(getValidTokenIndex(p.token0.address))
        stream.uint24(getValidTokenIndex(p.token1.address))
        stream.bigUInt(
          p.accountantExchangeRate,
          p.address,
          'accountantExchangeRate',
        )
        stream.bigUInt(
          p.token0RateData.exchangeRateInQuoteDecimals,
          p.address,
          'exchangeRateInQuoteDecimals',
        )
        stream.uint8(p.token0RateData.isPeggedToBase ? 1 : 0)
      } else if (pc instanceof STHypePoolCode) {
        const p = pc.pool
        stream.str16(pc.liquidityProvider)
        stream.uint8(PoolTypeIndex.STHype)
        stream.address(p.address)
        stream.uint24(getValidTokenIndex(p.token0.address))
        stream.uint24(getValidTokenIndex(p.token1.address))
      } else if (pc instanceof HyperBeatStablePoolCode) {
        const p = pc.pool
        stream.str16(pc.liquidityProvider)
        stream.uint8(PoolTypeIndex.HyperBeatStable)
        stream.address(p.vault)
        stream.address(p.redemptionVault)
        stream.uint24(getValidTokenIndex(p.token0.address))
        stream.uint24(getValidTokenIndex(p.token1.address))
        stream.address(p.mTokenDataAddress)
        stream.address(p.dataFeed)
        stream.uint8(p.stable ? 1 : 0)
        stream.bigUInt(p.price, p.address, 'price')
        stream.bigUInt(p.mTokenPrice, p.address, 'mTokenPrice')
        stream.bigUInt(p.instantFee, p.address, 'instantFee')
        stream.bigUInt(p.instantFeeRedeem, p.address, 'instantFeeRedeem')
        stream.bigUInt(p.minAmount, p.address, 'minAmount')
        stream.bigUInt(p.minAmountRedeem, p.address, 'minAmountRedeem')
        stream.uint8(p.supportsRedeem ? 1 : 0)
      } else if (pc instanceof HyperBrickPoolCode) {
        const p = pc.pool
        stream.str16(pc.liquidityProvider)
        stream.uint8(PoolTypeIndex.HyperBrick)
        stream.uint8(pc.version)
        stream.address(p.address)
        stream.address(p.router)
        stream.uint24(getValidTokenIndex(p.token0.address))
        stream.uint24(getValidTokenIndex(p.token1.address))
        stream.bigUInt(p.reserve0, p.address)
        stream.bigUInt(p.reserve1, p.address)
        stream.uint64(p.activeId)
        stream.uint64(p.binStep)
        stream.bigUInt(p.baseFactorBps, p.address, 'totalClaimed')
        stream.uint8(p.isValidPairX ? 1 : 0)
        stream.uint8(p.isValidPairY ? 1 : 0)
        stream.uint24(p.swapGasCostBuy)
        stream.uint24(p.swapGasCostSell)

        const binsF = p.binsF
        const binsB = p.binsB

        stream.uint32(Object.keys(binsF).length)
        stream.uint32(Object.keys(binsB).length)

        for (const [mapKey, mapping] of Object.entries(binsF)) {
          stream.uint64(Number(mapKey))
          stream.uint64(Object.keys(mapping).length)

          for (const [key, value] of Object.entries(mapping)) {
            stream.str16(key)
            if (typeof value === 'number') {
              stream.uint64(value)
            } else stream.bigUInt(value)
          }
        }

        for (const [mapKey, mapping] of Object.entries(binsB)) {
          stream.uint64(Number(mapKey))
          stream.uint64(Object.keys(mapping).length)

          for (const [key, value] of Object.entries(mapping)) {
            stream.str16(key)
            if (typeof value === 'number') {
              stream.uint64(value)
            } else stream.bigUInt(value)
          }
        }
      } else if (pc instanceof BalancerV3StablePoolCode) {
        const p = pc.pool

        if (cores.has(p.core.poolAddress)) return
        cores.add(p.core.poolAddress)

        stream.str16(pc.liquidityProvider)
        stream.uint8(PoolTypeIndex.BalancerV3Stable)
        stream.address(p.core.vault)
        stream.address(p.core.aggregatorRouter)
        stream.address(p.core.poolAddress)
        stream.uint24(p.core.tokens.length)
        p.core.tokens.forEach((t) => {
          stream.uint24(getValidTokenIndex(t.address))
        })
        stream.bigUInt(p.core.fee)
        stream.uint24(p.core.reserves.length)
        p.core.reserves.forEach((r) => {
          stream.bigUInt(r)
        })
        stream.bigUInt(p.core.ampPrecision)
        stream.bigUInt(p.core.startAmplificationValue)
        stream.bigUInt(p.core.endAmplificationValue)
        stream.bigUInt(p.core.startAmplificationChangeTime)
        stream.bigUInt(p.core.endAmplificationChangeTime)
        stream.uint24(p.core.tokenRatesProviders.length)
        p.core.tokenRatesProviders.forEach((a) => {
          stream.address(a)
        })
        stream.uint24(p.core.tokenRates.length)
        p.core.tokenRates.forEach((r) => {
          stream.bigUInt(r)
        })

        invariant(
          p.core.invariantCache,
          `Invariant cache is missing ${p.core.invariantCache}`,
        )

        stream.bigInt(p.core.invariantCache)
        stream.bigInt(p.core.maxSurgeFeePercentage)
        stream.bigInt(p.core.surgeThresholdPercentage)
      } else if (pc instanceof BurvePoolCode) {
        const p = pc.pool

        if (cores.has(p.multiPool.metadata.address)) return
        cores.add(p.multiPool.metadata.address)

        stream.str16(pc.liquidityProvider)
        stream.uint8(PoolTypeIndex.Burve)
        stream.address(p.multiPool.metadata.address)
        stream.uint24(p.multiPool.metadata.tokens.length)
        p.multiPool.metadata.tokens.forEach((t) => {
          stream.uint24(getValidTokenIndex(t.address))
        })
        stream.uint24(p.multiPool.metadata.vaults.length)
        p.multiPool.metadata.vaults.forEach((v) => {
          stream.address(v.address)
          stream.bigUInt(v.totalAssets)
          stream.bigUInt(v.dolomiteMarketId)
          stream.uint8(v.hasWithdrawLimit ? 1 : 0)
        })
        stream.uint24(p.multiPool.es.length)
        p.multiPool.es.forEach((e) => {
          stream.bigInt(e)
        })

        stream.uint24(p.multiPool.taxes.length)
        stream.uint24(p.multiPool.taxes[0].length)
        p.multiPool.taxes.forEach((row) => {
          row.forEach((value) => {
            stream.uint64(value * 10 ** 8)
          })
        })
        stream.uint24(p.multiPool.closures.size)
        p.multiPool.closures.forEach((closure) => {
          stream.uint32(closure.cid)
          stream.uint24(closure.balances.length)
          closure.balances.forEach((balance) => {
            stream.bigUInt(balance)
          })
          stream.bigUInt(closure.target)
        })

        stream.uint24(p.multiPool.blackListedClosures.size)

        p.multiPool.blackListedClosures.forEach((cid) => {
          stream.uint32(cid)
        })
      } else if (pc instanceof BlueberryPoolCode) {
        const p = pc.pool as BlueberryRPool
        stream.str16(pc.liquidityProvider)
        stream.uint8(PoolTypeIndex.Blueberry)
        stream.address(p.address)
        stream.uint24(getValidTokenIndex(p.token0.address))
        stream.uint24(getValidTokenIndex(p.token1.address))
        stream.float64(p.rate)
        stream.bigUInt(p.maxRedeemable)
        stream.bigUInt(p.minDeposit)
      } else if (pc instanceof BoringVaultPoolCode) {
        const p = pc.pool as BoringVaultRPool
        stream.str16(pc.liquidityProvider)
        stream.uint8(PoolTypeIndex.BoringVault)
        stream.uint24(getValidTokenIndex(p.token0.address))
        stream.uint24(getValidTokenIndex(p.token1.address))
        stream.float64(p.quoteRate)
        stream.uint24(p.depositGasEstimate)
        stream.address(pc.interactionContract)
        stream.uint8(pc.usesDepositorContract ? 1 : 0)
      } else if (pc instanceof BalancerV3WeightedPoolCode) {
        const p = pc.pool

        if (cores.has(p.core.poolAddress)) return
        cores.add(p.core.poolAddress)

        stream.str16(pc.liquidityProvider)
        stream.uint8(PoolTypeIndex.BalancerV3Weighted)
        stream.address(p.core.vault)
        stream.address(p.core.aggregatorRouter)
        stream.address(p.core.poolAddress)
        stream.uint24(p.core.tokens.length)
        p.core.tokens.forEach((t) => {
          stream.uint24(getValidTokenIndex(t.address))
        })
        stream.bigUInt(p.core.fee)
        stream.uint24(p.core.reserves.length)
        p.core.reserves.forEach((r) => {
          stream.bigUInt(r)
        })
        stream.uint24(p.core.weights.length)
        p.core.normalizedWeights.forEach((w) => {
          stream.bigUInt(w)
        })
        stream.uint24(p.core.tokenRates.length)
        p.core.tokenRates.forEach((r) => {
          stream.bigUInt(r)
        })
      } else if (pc instanceof LiquidCorePoolCode) {
        const p = pc.pool
        stream.str16(pc.liquidityProvider)
        stream.uint8(PoolTypeIndex.LiquidCore)
        stream.uint24(p.chainId)
        stream.address(p.address)
        stream.uint24(getValidTokenIndex(p.token0.address))
        stream.uint24(getValidTokenIndex(p.token1.address))
        stream.uint24(p.quotes.length)
        p.quotes.forEach((quote) => {
          stream.bigUInt(quote.amountIn)
          stream.bigUInt(quote.amountOut)
        })
        stream.uint24(p.swapGasCostBuy)
        stream.uint24(p.swapGasCostSell)
      } else {
        logger.error(`Serialization: unsupported pool type ${pc.pool.address}`)
      }
    } catch (err) {
      logger.error(
        `Error encountered while serializing pool ${pc.pool.uniqueID()} for ${pc.liquidityProvider}`,
        err,
        pc.pool,
      )
    }
  })

  return stream.getSerializedData()
}

// Deserialization - launching constructors
export function deserializePoolsBinary(
  data: Uint8Array,
  start = 0,
  existedTokens?: (a: string) => Token | undefined,
): {
  pools: PoolCode[]
  // newTokens: Token[]
  // existedTokensNumber: number
  blockNumber: number
  gasPrice: number
  extraData: unknown
  finish: number
} {
  const stream = new BinReadStream(data)
  stream.skip(start)
  const extraData = JSON.parse(stream.str16())
  const blockNumber = stream.uint64()
  const gasPrice = stream.uint64()

  const chainId = stream.float64() as ChainId
  const tokensNum = stream.uint24()
  const tokensArray: RToken[] = new Array(tokensNum)
  // const newTokens: Token[] = []
  // let existedTokensNumber = 0
  for (let i = 0; i < tokensNum; ++i) {
    const address = stream.address()
    const tokenRestDataLength = stream.uint16()
    const token = existedTokens?.(address)
    if (token) {
      tokensArray[i] = token as RToken
      stream.skip(tokenRestDataLength)
    } else {
      const name = stream.str16()
      const symbol = stream.str16()
      const decimals = stream.uint8()
      const token = new Token({
        chainId,
        address,
        name,
        symbol,
        decimals,
      })
      tokensArray[i] = token as RToken
    }
  }
  const poolsNum = stream.uint24()
  const pools: PoolCode[] = new Array(poolsNum)
  for (let i = 0, j = 0; j < poolsNum; j++) {
    const liquidityProvider = stream.str16() as ChainLiquidityProviders<ChainId>
    const poolType = stream.uint8() as PoolTypeIndex
    switch (poolType) {
      case PoolTypeIndex.Classic: {
        pools[i++] = new ConstantProductPoolCode(
          ConstantProductRPool.deserialize({
            stream,
            tokensArray,
            liquidityProvider,
          }),
          liquidityProvider,
        )
        break
      }
      case PoolTypeIndex.Concentrated:
        pools[i++] = new UniV3PoolCode(
          readUniV3Pool(stream, tokensArray),
          liquidityProvider as ChainLiquidityProviders<ChainId>,
        )
        break
      case PoolTypeIndex.ConcentratedDirectionalFees:
        pools[i++] = new UniV3DirectionalFeesPoolCode(
          readUniV3DirectionalFeesPool(stream, tokensArray),
          liquidityProvider as ChainLiquidityProviders<ChainId>,
        )
        break
      case PoolTypeIndex.Bridge:
        pools[i++] = new NativeWrapBridgePoolCode(
          readNativeWrapRPool(stream, tokensArray),
        )
        break
      case PoolTypeIndex.Izumi:
        pools[i++] = new IzumiPoolCode(readIzumiRPool(stream, tokensArray))
        break
      case PoolTypeIndex.Beradrome:
        pools[i++] = new BeradromePoolCode(
          readBeradromeRPool(stream, tokensArray),
        )
        break
      case PoolTypeIndex.BeradromeRedeem:
        pools[i++] = new BeradromeRedeemPoolCode(
          readBeradromeRedeemRPool(stream, tokensArray),
        )
        break
      case PoolTypeIndex.Bex:
        pools[i++] = new BexCrocSwapPoolCode(readBexRPool(stream, tokensArray))
        break
      case PoolTypeIndex.Berp:
        pools[i++] = new BerpPoolCode(readBerpRPool(stream, tokensArray))
        break
      case PoolTypeIndex.HoneySwap:
        pools[i++] = new HoneySwapPoolCode(
          readHoneySwapRPool(stream, tokensArray),
        )
        break
      case PoolTypeIndex.HoneySwapV2:
        pools[i++] = new HoneySwapPoolCodeV2(
          readHoneySwapV2RPool(stream, tokensArray),
        )
        break
      case PoolTypeIndex.Marginal:
        pools[i++] = new MarginalPoolCode(
          readMarginalRPool(stream, tokensArray),
        )
        break
      case PoolTypeIndex.BalancerV2ComposableStable:
        readBalV2ComposableStablePoolCore(stream, tokensArray)
          .createRPool()
          .forEach((p) => {
            pools[i++] = new BalancerV2ComposableStablePoolCode(
              p,
              liquidityProvider as ChainLiquidityProviders<BalancerV2SupportedChainIds>,
            )
          })
        break
      case PoolTypeIndex.BalancerV2Fx:
        readBalV2FxPoolCore(stream, tokensArray)
          .createRPool()
          .forEach((p) => {
            pools[i++] = new BalV2FxPoolPoolCode(
              p,
              liquidityProvider as ChainLiquidityProviders<BalancerV2SupportedChainIds>,
            )
          })
        break
      case PoolTypeIndex.BalancerV2Weighted:
        readBalV2WeightedPoolCore(stream, tokensArray)
          .createRPool()
          .forEach((p) => {
            pools[i++] = new BalancerV2WeightedPoolCode(
              p,
              liquidityProvider as ChainLiquidityProviders<BalancerV2SupportedChainIds>,
            )
          })
        break
      case PoolTypeIndex.WeBera:
        pools[i++] = new WeBeraPoolCode(readWeBeraRPool(stream, tokensArray))
        break
      case PoolTypeIndex.Panda:
        pools[i++] = new PandaPoolCode(readPandaRPool(stream, tokensArray))
        break
      case PoolTypeIndex.OrigamiV2:
        pools[i++] = new OrigamiV2PoolCode(
          readOrigamiV2RPool(stream, tokensArray),
        )
        break
      case PoolTypeIndex.PendleSY:
        pools[i++] = new PendleSYPoolCode(
          readPendleSYRPool(stream, tokensArray),
        )
        break
      case PoolTypeIndex.PendleMarket:
        pools[i++] = new PendleMarketPoolCode(
          readPendleMarketPool(stream, tokensArray),
        )
        break
      case PoolTypeIndex.OpenState:
        pools[i++] = new OpenStatePoolCode(readOsBGTRPool(stream, tokensArray))
        break
      case PoolTypeIndex.IBera:
        pools[i++] = new IBeraPoolCode(readIBeraPool(stream, tokensArray))
        break
      case PoolTypeIndex.Obric:
        pools[i++] = new ObricPoolCode(readObricRPool(stream, tokensArray))
        break
      case PoolTypeIndex.YBera:
        pools[i++] = new YBeraPoolCode(readYBeraRPool(stream, tokensArray))
        break
      case PoolTypeIndex.PBera:
        pools[i++] = new PberaPoolCode(readPBeraRPool(stream, tokensArray))
        break
      case PoolTypeIndex.BrownFi:
        pools[i++] = new BrownFiPoolCode(readBrownFiPool(stream, tokensArray))
        break
      case PoolTypeIndex.BrownFiV2:
        pools[i++] = new BrownFiV2PoolCode(
          readBrownFiV2Pool(stream, tokensArray),
        )
        break
      case PoolTypeIndex.Nabla:
        readNablaPoolCore(stream, tokensArray)
          .createRPool()
          .forEach((p) => {
            pools[i++] = new NablaPoolCode(
              p,
              liquidityProvider as ChainLiquidityProviders<NablaSupportedChainIds>,
            )
          })
        break
      case PoolTypeIndex.Valantis:
        pools[i++] = new ValantisPoolCode(
          readValantisRPool(stream, tokensArray),
          liquidityProvider as ChainLiquidityProviders<ValantisV2ChainId>,
        )
        break
      case PoolTypeIndex.Velodrome:
        pools[i++] = readVelodrome(
          stream,
          tokensArray,
          liquidityProvider as ChainLiquidityProviders,
        )
        break
      case PoolTypeIndex.CurveStable:
        readCurveStablePoolCore(stream, tokensArray)
          .createRPool()
          .forEach((p) => {
            pools[i++] = new CurveStablePoolCode(
              p,
              liquidityProvider as ChainLiquidityProviders<CurveStableSupportedChainIds>,
            )
          })
        break
      case PoolTypeIndex.WooFi:
        readWoofiPoolCore(stream, tokensArray)
          .createRPool()
          .forEach((p) => {
            pools[i++] = new WooFiPoolCode(p)
          })
        break
      case PoolTypeIndex.CurveV2:
        pools[i++] = new CurveV2PoolCode(
          readCurveV2RPool(stream, tokensArray),
          liquidityProvider as ChainLiquidityProviders<CurveV2SupportedChainIds>,
        )
        break
      case PoolTypeIndex.ERC4626:
        pools[i++] = new ERC4626PoolCode(
          readERC4626RPool(stream, tokensArray),
          liquidityProvider as ChainLiquidityProviders,
        )
        break
      case PoolTypeIndex.KHype:
        pools[i++] = new KHypePoolCode(readKHypePool(stream, tokensArray))
        break
      case PoolTypeIndex.LHype:
        pools[i++] = new LHypePoolCode(readLHypePool(stream, tokensArray))
        break
      case PoolTypeIndex.STHype:
        pools[i++] = new STHypePoolCode(readSTHypePool(stream, tokensArray))
        break
      case PoolTypeIndex.HyperBeatStable:
        pools[i++] = new HyperBeatStablePoolCode(
          readHyperBeatStablePool(stream, tokensArray),
        )
        break
      case PoolTypeIndex.HyperBrick: {
        const { pool, lfjVersion } = readHyperBrickRPool(stream, tokensArray)
        pools[i++] = new HyperBrickPoolCode(
          pool,
          liquidityProvider as ChainLiquidityProviders,
          lfjVersion,
        )
        break
      }
      case PoolTypeIndex.BalancerV3Stable:
        readBalV3StablePoolCore(stream, tokensArray)
          .createRPool()
          .forEach((p) => {
            pools[i++] = new BalancerV3StablePoolCode(
              p,
              liquidityProvider as ChainLiquidityProviders,
            )
          })
        break
      case PoolTypeIndex.Burve:
        readBurveMultiPool(stream, tokensArray)
          .createBurveRPools()
          .forEach((p) => {
            pools[i++] = new BurvePoolCode(p)
          })
        break
      case PoolTypeIndex.Blueberry: {
        pools[i++] = new BlueberryPoolCode(
          readBlueberryRPool(stream, tokensArray),
        )
        break
      }
      case PoolTypeIndex.BoringVault: {
        pools[i++] = new BoringVaultPoolCode(
          readBoringVaultRPool(stream, tokensArray),
          liquidityProvider as ChainLiquidityProviders,
          stream.address(), // interactionContract
          stream.uint8() === 1, // usesDepositorContract
        )
        break
      }
      case PoolTypeIndex.BalancerV3Weighted:
        readBalV3WeightedPoolCore(stream, tokensArray)
          .createRPool()
          .forEach((p) => {
            pools[i++] = new BalancerV3WeightedPoolCode(
              p,
              liquidityProvider as ChainLiquidityProviders,
            )
          })
        break
      case PoolTypeIndex.LiquidCore:
        pools[i++] = new LiquidCorePoolCode(
          readLiquidCoreRPool(stream, tokensArray),
        )
        break
      default:
        throw poolType satisfies never
    }
  }

  return { pools, blockNumber, gasPrice, extraData, finish: stream.position }
}

function readBrownFiPool(
  stream: BinReadStream,
  tokensArray: RToken[],
): BrownFiRPool {
  const chainId = stream.uint24()
  const router = stream.address()
  const address = stream.address()
  const token0 = tokensArray[stream.uint24()] as RToken
  const token1 = tokensArray[stream.uint24()] as RToken
  const reserve0 = stream.bigUInt()
  const reserve1 = stream.bigUInt()
  const kappa = stream.bigUInt()
  const fee = stream.uint24()
  const baseOraclePrice = stream.uint64()
  const quoteOraclePrice = stream.uint64()
  const decimalShift = stream.uint8()
  const qti = stream.uint8()

  const chunksLength = stream.uint24()
  const originalLength = stream.uint24()

  const chunks: Uint8Array[] = []
  for (let _i = 0; _i < chunksLength; _i++) {
    const chunk = stream.bytes32()
    chunks.push(hexToBytes(chunk))
  }

  if (!isSupportedBrownFiChainid(chainId)) {
    logger.error(`BrownFi Pool Serialisation: Unsupported ChainId ${chainId}`)
    throw new Error('unsupported BrownFi ChainId')
  }

  const updateFeeData = SplitByteStream.joinBytes(chunks, originalLength)
  return new BrownFiRPool(
    chainId,
    router,
    address,
    token0,
    token1,
    reserve0,
    reserve1,
    kappa,
    fee,
    BigInt(baseOraclePrice),
    BigInt(quoteOraclePrice),
    BigInt(decimalShift),
    BigInt(qti),
    [updateFeeData],
  )
}

function readBrownFiV2Pool(
  stream: BinReadStream,
  tokensArray: RToken[],
): BrownFiV2RPool {
  const chainId = stream.uint24() as BrownFiV2ChainId
  const router = stream.address()
  const address = stream.address()
  const token0 = tokensArray[stream.uint24()] as RToken
  const token1 = tokensArray[stream.uint24()] as RToken
  const reserve0 = stream.bigUInt()
  const reserve1 = stream.bigUInt()
  const price0 = stream.bigUInt()
  const price1 = stream.bigUInt()
  const kappa = stream.bigUInt()
  const lambda = stream.bigUInt()
  const fee = stream.uint24()

  const chunksLength = stream.uint24()
  const originalLength = stream.uint24()

  const chunks: Uint8Array[] = []
  for (let _i = 0; _i < chunksLength; _i++) {
    const chunk = stream.bytes32()
    chunks.push(hexToBytes(chunk))
  }

  const updateFeeData = SplitByteStream.joinBytesHex(chunks, originalLength)

  if (!isSupportedBrownFiV2Chainid(chainId)) {
    logger.error(`BrownFiV2 Pool Serialisation: Unsupported ChainId ${chainId}`)
    throw new Error('unsupported BrownFiV2 ChainId')
  }
  return new BrownFiV2RPool(
    chainId,
    router,
    address,
    token0,
    token1,
    BigInt(price0),
    BigInt(price1),
    reserve0,
    reserve1,
    kappa,
    lambda,
    fee,
    updateFeeData,
  )
}
function readUniV3Pool(
  stream: BinReadStream,
  tokensArray: RToken[],
): UniV3Pool {
  const address = stream.address()
  const token0 = tokensArray[stream.uint24()] as RToken
  const token1 = tokensArray[stream.uint24()] as RToken
  const fee = stream.uint24() / FEE_FRACTIONS
  const reserve0 = stream.bigUInt()
  const reserve1 = stream.bigUInt()
  const nearestTick = stream.uint24()
  const liquidity = stream.bigUInt()
  const sqrtPriceX96 = stream.bigUInt()
  const ticksLen = stream.uint24()
  const ticks = new Array(ticksLen)
  for (let i = 0; i < ticksLen; ++i) {
    const index = stream.int24()
    const DLiquidity = stream.bigInt()
    ticks[i] = { index, DLiquidity }
  }
  const swapBuyGas = stream.uint24()
  const swapSellGas = stream.uint24()
  const stepGasCost = stream.uint24()
  return new UniV3Pool(
    address,
    token0,
    token1,
    fee,
    reserve0,
    reserve1,
    0, // tick is not needed if we already have nearestTick
    liquidity,
    sqrtPriceX96,
    ticks,
    swapBuyGas,
    swapSellGas,
    stepGasCost,
    nearestTick,
  )
}

function readUniV3DirectionalFeesPool(
  stream: BinReadStream,
  tokensArray: RToken[],
): UniV3DirectionalFeesPool {
  const address = stream.address()
  const token0 = tokensArray[stream.uint24()] as RToken
  const token1 = tokensArray[stream.uint24()] as RToken
  const buyFee = stream.uint24() / FEE_FRACTIONS
  const sellFee = stream.uint24() / FEE_FRACTIONS
  const reserve0 = stream.bigUInt()
  const reserve1 = stream.bigUInt()
  const nearestTick = stream.uint24()
  const liquidity = stream.bigUInt()
  const sqrtPriceX96 = stream.bigUInt()
  const ticksLen = stream.uint24()
  const ticks = new Array(ticksLen)
  for (let i = 0; i < ticksLen; ++i) {
    const index = stream.int24()
    const DLiquidity = stream.bigInt()
    ticks[i] = { index, DLiquidity }
  }
  const swapBuyGas = stream.uint24()
  const swapSellGas = stream.uint24()
  return new UniV3DirectionalFeesPool(
    address,
    token0,
    token1,
    buyFee,
    sellFee,
    reserve0,
    reserve1,
    0, // tick is not needed if we already have nearestTick
    liquidity,
    sqrtPriceX96,
    ticks,
    swapBuyGas,
    swapSellGas,
    nearestTick,
  )
}

function readNativeWrapRPool(
  stream: BinReadStream,
  tokensArray: RToken[],
): BridgeUnlimited {
  const address = stream.address()
  const token0 = tokensArray[stream.uint24()] as RToken
  const token1 = tokensArray[stream.uint24()] as RToken
  const fee = stream.uint24() / FEE_FRACTIONS
  return new BridgeUnlimited(address, token0, token1, fee)
}

function readIzumiRPool(stream: BinReadStream, tokensArray: RToken[]) {
  const address = stream.address()
  const token0 = tokensArray[stream.uint24()] as RToken
  const token1 = tokensArray[stream.uint24()] as RToken
  const fee = stream.uint24()
  const reserve0 = stream.bigUInt()
  const reserve1 = stream.bigUInt()
  const nearestPoint = stream.int24()
  const liquidity = stream.bigUInt()
  const liquidityX = stream.bigUInt()
  const sqrtPriceX96 = stream.bigUInt()
  const pointsLen = stream.uint24()
  const points: CLTick[] = new Array(pointsLen)
  for (let i = 0; i < pointsLen; ++i) {
    const index = stream.int24()
    const DLiquidity = stream.bigInt()
    points[i] = { index, DLiquidity }
  }
  const pointDelta = stream.uint24()
  const limitOrdersXLen = stream.uint24()
  const limitOrdersX: LimitOrder[] = new Array(limitOrdersXLen)
  for (let i = 0; i < limitOrdersXLen; ++i) {
    const index = stream.int24()
    const sellingToken = stream.bigInt()
    limitOrdersX[i] = { index, sellingToken }
  }
  const limitOrdersYLen = stream.uint24()
  const limitOrdersY: LimitOrder[] = new Array(limitOrdersYLen)
  for (let i = 0; i < limitOrdersYLen; ++i) {
    const index = stream.int24()
    const sellingToken = stream.bigInt()
    limitOrdersY[i] = { index, sellingToken }
  }
  return new IzumiPool(
    address,
    token0,
    token1,
    fee,
    reserve0,
    reserve1,
    nearestPoint,
    liquidity,
    liquidityX,
    sqrtPriceX96,
    points,
    pointDelta,
    limitOrdersX,
    limitOrdersY,
  )
}

function readBeradromeRPool(
  stream: BinReadStream,
  tokensArray: RToken[],
): BeradromeRPool {
  const address = stream.address()
  const token0 = tokensArray[stream.uint24()] as RToken
  const token1 = tokensArray[stream.uint24()] as RToken
  const reserve0 = stream.bigUInt()
  const reserve1 = stream.bigUInt()
  const virtualReserve0 = stream.bigUInt()
  return new BeradromeRPool(
    address,
    token0,
    token1,
    virtualReserve0,
    reserve0,
    reserve1,
  )
}

function readBeradromeRedeemRPool(
  stream: BinReadStream,
  tokensArray: RToken[],
): BeradromeRedeemRPool {
  const address = stream.address()
  const token0 = tokensArray[stream.uint24()] as RToken
  const token1 = tokensArray[stream.uint24()] as RToken
  const frRes0 = stream.bigUInt()
  return new BeradromeRedeemRPool(address, token0, token1, frRes0)
}

function readBexRPool(
  stream: BinReadStream,
  tokensArray: RToken[],
): BexCrocSwapRPool {
  const address = stream.address()
  const token0 = tokensArray[stream.uint24()] as RToken
  const token1 = tokensArray[stream.uint24()] as RToken
  const reserve0 = stream.bigUInt()
  const reserve1 = stream.bigUInt()
  const poolIdx = stream.uint16()
  const beraCrocMultiSwap = stream.address()
  invariant(
    isValidPoolIdx(poolIdx),
    `Invalid bex pools should never be received: ${poolIdx}`,
  )
  return new BexCrocSwapRPool(
    address,
    token0,
    token1,
    reserve0,
    reserve1,
    poolIdx,
    beraCrocMultiSwap,
  )
}

function readBerpRPool(
  stream: BinReadStream,
  tokensArray: RToken[],
): BerpRPool {
  const address = stream.address()
  const token0 = tokensArray[stream.uint24()] as RToken
  const token1 = tokensArray[stream.uint24()] as RToken
  const reserve1 = stream.bigUInt()
  const shareToAssetsPrice = stream.bigUInt()

  return new BerpRPool(address, token0, token1, reserve1, shareToAssetsPrice)
}

function readHoneySwapRPool(
  stream: BinReadStream,
  tokensArray: RToken[],
): HoneySwapRPool {
  const address = stream.address()
  const token0 = tokensArray[stream.uint24()] as RToken
  const token1 = tokensArray[stream.uint24()] as RToken
  const fee = stream.uint24() / FEE_FRACTIONS
  const reserve0 = stream.bigUInt()

  return new HoneySwapRPool(address, token0, token1, fee, reserve0)
}

function readHoneySwapV2RPool(
  stream: BinReadStream,
  tokensArray: RToken[],
): HoneySwapRPoolV2 {
  const address = stream.address()
  const token0 = tokensArray[stream.uint24()] as RToken
  const token1 = tokensArray[stream.uint24()] as RToken
  const mintFee = stream.uint24() / FEE_FRACTIONS
  const redeemFee = stream.uint24() / FEE_FRACTIONS
  const reserve0 = stream.bigUInt()
  const isBasketModeMint = stream.uint8() > 0
  const isBasketModeRedeem = stream.uint8() > 0
  const cappedGlobalMint = stream.uint8() > 0
  const cappedGlobalRedeem = stream.uint8() > 0
  const cappedRelative = stream.uint8() > 0
  const totalShares = stream.bigUInt()
  const totalAssets = stream.bigUInt()
  const vaultShares = stream.bigUInt()
  const vaultTotalAssets = stream.bigUInt()
  const polFeeCollectorFeeRate = stream.bigUInt()
  const collectedAssetFeesShares = stream.bigUInt()

  const numMappings = stream.uint16()

  const deserializedObj: Record<string, Record<string, bigint | string>> = {}

  for (let i = 0; i < numMappings; ++i) {
    const mapKey = stream.str16()
    const numKeyValuePairs = stream.uint16()
    const deserializedMapping: Record<string, bigint | Address> = {}

    for (let j = 0; j < numKeyValuePairs; ++j) {
      const key = stream.str16()
      const value = j === 0 ? stream.address() : stream.bigInt()
      deserializedMapping[key] = value
    }

    deserializedObj[mapKey] = deserializedMapping
  }

  return new HoneySwapRPoolV2(
    address,
    token0,
    token1,
    mintFee,
    redeemFee,
    reserve0,
    isBasketModeMint,
    isBasketModeRedeem,
    cappedGlobalMint,
    cappedGlobalRedeem,
    cappedRelative,
    totalShares,
    totalAssets,
    vaultShares,
    vaultTotalAssets,
    polFeeCollectorFeeRate,
    collectedAssetFeesShares,
    // biome-ignore lint/suspicious/noExplicitAny: object already validated
    deserializedObj as any,
  )
}

function readMarginalRPool(
  stream: BinReadStream,
  tokensArray: RToken[],
): MarginalRPool {
  const address = stream.address()
  const token0 = tokensArray[stream.uint24()] as RToken
  const token1 = tokensArray[stream.uint24()] as RToken
  const liquidity = stream.bigUInt()
  const sqrtPriceX96 = stream.bigUInt()

  return new MarginalRPool(address, token0, token1, liquidity, sqrtPriceX96)
}

function readBalV2ComposableStablePoolCore(
  stream: BinReadStream,
  tokensArray: RToken[],
): ComposableStablePoolCore {
  const vault = stream.address()
  const poolId = stream.bytes32()

  const tokensLength = stream.uint24()
  const tokens: RToken[] = []
  for (let i = 0; i < tokensLength; ++i) {
    tokens.push(tokensArray[stream.uint24()] as RToken)
  }
  const fee = stream.bigUInt()

  const reservesLength = stream.uint24()
  const reserves: bigint[] = []
  for (let i = 0; i < reservesLength; ++i) {
    reserves.push(stream.bigUInt())
  }

  const ampPrecision = stream.bigUInt()
  const startAmplificationValue = stream.bigUInt()
  const endAmplificationValue = stream.bigUInt()
  const startAmplificationChangeTime = stream.bigUInt()
  const endAmplificationChangeTime = stream.bigUInt()
  const tokenRatesCacheLength = stream.uint24()
  const tokenRatesCache: bigint[] = []

  for (let i = 0; i < tokenRatesCacheLength; ++i) {
    tokenRatesCache.push(stream.bigUInt())
  }

  const invariant = stream.bigInt()

  const core = new ComposableStablePoolCore({
    vault,
    tokens,
    fee,
    poolId,
    reserves,
    ampPrecision,
    startAmplificationValue,
    endAmplificationValue,
    startAmplificationChangeTime,
    endAmplificationChangeTime,
    tokenRatesCache,
    invariant,
  })

  return core
}

function readBalV2FxPoolCore(
  stream: BinReadStream,
  tokensArray: RToken[],
): BalV2FXPoolCore {
  const vault = stream.address()
  const poolId = stream.bytes32()

  const tokensLength = stream.uint24()
  const tokens: RToken[] = []
  for (let i = 0; i < tokensLength; ++i) {
    tokens.push(tokensArray[stream.uint24()] as RToken)
  }
  const fee = stream.bigUInt()

  const reservesLength = stream.uint24()
  const reserves: bigint[] = []
  for (let i = 0; i < reservesLength; ++i) {
    reserves.push(stream.bigUInt())
  }

  const alpha = stream.bigUInt()
  const beta = stream.bigUInt()
  const lambda = stream.bigUInt()
  const delta = stream.bigUInt()
  const epsilon = stream.bigUInt()

  const tokenFxOracleDecimalsLength = stream.uint24()
  const tokenFxOracleDecimals: number[] = []
  for (let i = 0; i < tokenFxOracleDecimalsLength; ++i) {
    tokenFxOracleDecimals.push(stream.uint8())
  }

  const tokenLatestFxPricesLength = stream.uint24()
  const tokenLatestFxPrices: bigint[] = []
  for (let i = 0; i < tokenLatestFxPricesLength; ++i) {
    tokenLatestFxPrices.push(stream.bigUInt())
  }

  const core = new BalV2FXPoolCore({
    vault,
    tokens,
    fee,
    poolId,
    reserves,
    alpha,
    beta,
    lambda,
    delta,
    epsilon,
    tokenFxOracleDecimals,
    tokenLatestFxPrices,
  })

  return core
}

function readBalV2WeightedPoolCore(
  stream: BinReadStream,
  tokensArray: RToken[],
): WeightedPoolCore {
  const vault = stream.address()
  const poolId = stream.bytes32()

  const tokensLength = stream.uint24()
  const tokens: RToken[] = []
  for (let i = 0; i < tokensLength; ++i) {
    tokens.push(tokensArray[stream.uint24()] as RToken)
  }

  const fee = stream.bigUInt()

  const reservesLength = stream.uint24()
  const reserves: bigint[] = []
  for (let i = 0; i < reservesLength; ++i) {
    reserves.push(stream.bigUInt())
  }

  const weightsLength = stream.uint24()
  const weights: bigint[] = []
  for (let i = 0; i < weightsLength; ++i) {
    weights.push(stream.bigUInt())
  }

  return new WeightedPoolCore({
    vault,
    tokens,
    fee,
    poolId,
    reserves,
    weights,
  })
}

function readWeBeraRPool(
  stream: BinReadStream,
  tokensArray: RToken[],
): WeBeraRPool {
  const token0 = tokensArray[stream.uint24()] as RToken
  const token1 = tokensArray[stream.uint24()] as RToken
  const reserve0 = stream.bigUInt()
  const reserve1 = stream.bigUInt()

  return new WeBeraRPool(token0, token1, reserve0, reserve1)
}

function readPandaRPool(
  stream: BinReadStream,
  tokensArray: RToken[],
): PandaRPool {
  const address = stream.address()
  const token0 = tokensArray[stream.uint24()] as RToken
  const token1 = tokensArray[stream.uint24()] as RToken
  const reserve0 = stream.bigUInt()
  const reserve1 = stream.bigUInt()
  const buyFee = stream.uint24() / FEE_FRACTIONS
  const sellFee = stream.uint24() / FEE_FRACTIONS
  const liquidity = stream.bigUInt()
  const sqrtPa = stream.bigUInt()
  const sqrtPb = stream.bigUInt()
  const minTradeSize = stream.bigUInt()
  const totalRaise = stream.bigUInt()

  return new PandaRPool(
    address,
    token0,
    token1,
    reserve0,
    reserve1,
    buyFee,
    sellFee,
    liquidity,
    sqrtPa,
    sqrtPb,
    minTradeSize,
    totalRaise,
  )
}

function readOrigamiV2RPool(
  stream: BinReadStream,
  tokensArray: RToken[],
): OrigamiV2RPool {
  const token0 = tokensArray[stream.uint24()] as RToken
  const token1 = tokensArray[stream.uint24()] as RToken
  const reserve0 = stream.bigUInt()
  const reserve1 = stream.bigUInt()
  const withdrawFee = stream.uint16() * SMALL_FEE_FRACTION

  return new OrigamiV2RPool(token0, token1, reserve0, reserve1, withdrawFee)
}

function readPendleSYRPool(
  stream: BinReadStream,
  tokensArray: RToken[],
): PendleSYRPool {
  const token0 = tokensArray[stream.uint24()] as RToken
  const token1 = tokensArray[stream.uint24()] as RToken

  return new PendleSYRPool(token0, token1)
}

function readPendleMarketPool(
  stream: BinReadStream,
  tokensArray: RToken[],
): PendleMarketRPool {
  const address = stream.address()
  const token0 = tokensArray[stream.uint24()] as RToken
  const token1 = tokensArray[stream.uint24()] as RToken
  const marketState = {
    totalPt: stream.bigUInt(),
    totalSy: stream.bigUInt(),
    scalarRoot: stream.bigInt(),
    expiry: BigInt(stream.uint32()),
    lnFeeRateRoot: stream.bigUInt(),
    reserveFeePercent: stream.uint8(),
    lastLnImpliedRate: stream.bigUInt(),
  }
  const pyIndex = stream.bigUInt()
  const currTimestamp = BigInt(stream.uint32())

  return new PendleMarketRPool(
    address,
    token0,
    token1,
    marketState,
    pyIndex,
    currTimestamp,
  )
}

function readOsBGTRPool(
  stream: BinReadStream,
  tokensArray: RToken[],
): OpenStateRPool {
  const token0 = tokensArray[stream.uint24()] as RToken
  const token1 = tokensArray[stream.uint24()] as RToken
  const psm = stream.address()
  const reserve0 = stream.bigUInt()
  const reserve1 = stream.bigUInt()
  const entryFee = stream.uint16()
  const exitFee = stream.uint16()
  const isExtractorExempt = stream.uint8() > 0
  const totalShares = stream.bigUInt()

  return new OpenStateRPool(
    token0,
    token1,
    psm,
    reserve0,
    reserve1,
    entryFee,
    exitFee,
    isExtractorExempt,
    totalShares,
  )
}

function readIBeraPool(
  stream: BinReadStream,
  tokensArray: RToken[],
): IBeraRPool {
  const address = stream.address()
  const token0 = tokensArray[stream.uint24()] as RToken
  const token1 = tokensArray[stream.uint24()] as RToken
  const deposits = stream.bigUInt()
  const totalSupply = stream.bigUInt()
  const feeReceivorBalance = stream.bigUInt()
  const shareholderFees = stream.bigUInt()
  const feeShareholders = stream.uint64()

  return new IBeraRPool(
    address,
    token0,
    token1,
    deposits,
    totalSupply,
    feeReceivorBalance,
    shareholderFees,
    feeShareholders,
  )
}

function readObricRPool(
  stream: BinReadStream,
  tokensArray: RToken[],
): ObricRPool {
  const address = stream.address()
  const token0 = tokensArray[stream.uint24()] as RToken
  const token1 = tokensArray[stream.uint24()] as RToken
  const reserve0 = stream.bigUInt()
  const reserve1 = stream.bigUInt()
  const xK = stream.bigUInt()
  const k = stream.bigUInt()
  const fee = stream.uint24()
  const multMaxAge = stream.uint32()
  const multUpdateTime = stream.uint32()
  const isLocked = stream.uint8() > 0

  return new ObricRPool(
    address,
    token0,
    token1,
    reserve0,
    reserve1,
    xK,
    k,
    BigInt(fee),
    multMaxAge,
    multUpdateTime,
    isLocked,
  )
}

function readYBeraRPool(
  stream: BinReadStream,
  tokensArray: RToken[],
): YBERAPool {
  const token0 = tokensArray[stream.uint24()] as RToken
  const token1 = tokensArray[stream.uint24()] as RToken

  return new YBERAPool(token0, token1)
}

function readPBeraRPool(
  stream: BinReadStream,
  tokensArray: RToken[],
): PBERARPool {
  const stacker = stream.address()
  const token0 = tokensArray[stream.uint24()] as RToken
  const token1 = tokensArray[stream.uint24()] as RToken

  return new PBERARPool(stacker, token0, token1)
}

function readERC4626RPool(
  stream: BinReadStream,
  tokensArray: RToken[],
): ERC4626RPool {
  const address = stream.address()
  const token0 = tokensArray[stream.uint24()] as RToken
  const token1 = tokensArray[stream.uint24()] as RToken
  const res0 = stream.bigUInt()
  const res1 = stream.bigUInt()
  const swapGasCostBuy = stream.uint24()
  const swapGasCostSell = stream.uint24()
  const supportedDirection = stream.uint8() as ERC4626SupportedDirection

  return new ERC4626RPool(
    address,
    token0,
    token1,
    res0,
    res1,
    swapGasCostBuy,
    swapGasCostSell,
    supportedDirection,
  )
}

function readNablaPoolCore(
  stream: BinReadStream,
  tokensArray: RToken[],
): NablaPoolCore {
  const portal = stream.address()
  const router = stream.address()

  const poolStatesLength = stream.uint24()

  const nablaPoolStates: Omit<
    NablaPoolState,
    'router' | 'oraclePricePublishTime'
  >[] = []

  for (let i = 0; i < poolStatesLength; ++i) {
    const asset = tokensArray[stream.uint24()] as RToken
    const pool = stream.address()
    const curveBeta = stream.bigInt()
    const curveC = stream.bigInt()
    const reserve = stream.bigUInt()
    const reserveWithSlippage = stream.bigUInt()
    const totalLiabilities = stream.bigUInt()
    const fee = stream.uint32()
    const lpFee = stream.uint32()
    const maxCoverageRatioForSwapIn = stream.bigUInt()
    const oracle = stream.address()
    const oraclePrice = stream.bigUInt()
    nablaPoolStates.push({
      asset,
      pool,
      curveBeta,
      curveC,
      reserve,
      reserveWithSlippage,
      totalLiabilities,
      fee,
      lpFee,
      maxCoverageRatioForSwapIn,
      oracle,
      oraclePrice,
    })
  }

  const swapGasCost = stream.uint24()
  const core = new NablaPoolCore(portal, router, nablaPoolStates, swapGasCost)

  return core
}

function readValantisRPool(
  stream: BinReadStream,
  tokensArray: RToken[],
): ValantisRPoolType {
  const address = stream.address() as Address
  const token0 = tokensArray[stream.uint24()] as RToken
  const token1 = tokensArray[stream.uint24()] as RToken
  const reserve0 = stream.bigUInt()
  const reserve1 = stream.bigUInt()
  const amountToken1LendingPool = stream.bigUInt()
  const minThresholdToken1 = stream.bigUInt()
  const maxThresholdToken1 = stream.bigUInt()
  const typeTag = stream.uint8()

  switch (typeTag) {
    case ValantisPoolType.kHype: {
      const totalStaked = stream.bigUInt()
      const totalClaimed = stream.bigUInt()
      const totalSlashing = stream.bigUInt()
      const totalRewards = stream.bigUInt()
      const totalSupply = stream.bigUInt()

      const feeLen = stream.uint16()
      const feeStepsBitwise: number[] = new Array(feeLen)
      for (let i = 0; i < feeLen; i++) feeStepsBitwise[i] = stream.uint16()

      return new ValantisKHypeRPool({
        valantisPoolType: ValantisPoolType.kHype,
        address,
        token0,
        token1,
        reserve0,
        reserve1,
        amountToken1LendingPool,
        minThresholdToken1,
        maxThresholdToken1,
        feeStepsBitwise,
        totalStaked,
        totalClaimed,
        totalSlashing,
        totalRewards,
        totalSupply,
      })
    }
    case ValantisPoolType.stHype: {
      const feeLen = stream.uint16()
      const feeStepsBitwise: number[] = new Array(feeLen)
      for (let i = 0; i < feeLen; i++) feeStepsBitwise[i] = stream.uint16()

      return new ValantisSTHypeRPool({
        valantisPoolType: ValantisPoolType.stHype,
        address,
        token0,
        token1,
        reserve0,
        reserve1,
        amountToken1LendingPool,
        minThresholdToken1,
        maxThresholdToken1,
        feeStepsBitwise,
      })
    }
    default: {
      throw new Error('Invalid Valantis PoolType')
    }
  }
}

function readVelodrome(
  stream: BinReadStream,
  tokensArray: RToken[],
  liquidityProvider: ChainLiquidityProviders,
): VelodromePoolCode {
  const address = stream.address()
  const token0 = tokensArray[stream.uint24()] as RToken
  const token1 = tokensArray[stream.uint24()] as RToken
  const fee = stream.uint16() / SMALL_FEE_FRACTION
  const reserve0 = stream.bigUInt()
  const reserve1 = stream.bigUInt()
  const isStable = stream.uint8() > 0
  const buyGasCost = stream.uint24()
  const sellGasCost = stream.uint24()
  return VelodromePoolCode.from({
    address,
    token0,
    token1,
    fee,
    reserve0,
    reserve1,
    isStable,
    liquidityProvider,
    buyGasCost,
    sellGasCost,
  })
}

function readCurveStablePoolCore(
  stream: BinReadStream,
  tokensArray: RToken[],
): CurveStablePoolCore {
  const poolAddress = stream.address()
  const tokensLength = stream.uint24()
  const tokens: RToken[] = []
  for (let i = 0; i < tokensLength; ++i) {
    tokens.push(tokensArray[stream.uint24()] as RToken)
  }

  const reservesLength = stream.uint24()
  const reserves: bigint[] = []
  for (let i = 0; i < reservesLength; ++i) {
    reserves.push(stream.bigUInt())
  }
  const ratesLength = stream.uint24()
  const rateMultipliers: bigint[] = []
  for (let i = 0; i < ratesLength; ++i) {
    rateMultipliers.push(stream.bigUInt())
  }
  const fee = stream.bigUInt()

  const offpegFeeMultiplier = stream.bigUInt()
  const initialA = stream.bigUInt()
  const futureA = stream.bigUInt()
  const initialATime = stream.bigUInt()
  const futureATime = stream.bigUInt()

  const poolAssetTypesLength = stream.uint24()
  const poolAssetTypes: CurveAssetType[] = []
  for (let i = 0; i < poolAssetTypesLength; ++i) {
    poolAssetTypes.push(stream.uint8() as CurveAssetType)
  }

  const swapGasCostBuy = stream.uint24()
  const swapGasCostSell = stream.uint24()

  const core = new CurveStablePoolCore({
    poolAddress,
    tokens,
    fee,
    reserves,
    rateMultipliers,
    offpegFeeMultiplier,
    initialA,
    futureA,
    initialATime,
    futureATime,
    poolAssetTypes,
    swapGasCostBuy,
    swapGasCostSell,
  })

  return core
}

function readWoofiPoolCore(
  stream: BinReadStream,
  tokensArray: RToken[],
): WoofiPoolCore {
  const portal = stream.address()
  const router = stream.address()
  const quoteToken = stream.address()
  const feeReceiver = stream.address()

  const poolStatesLength = stream.uint24()

  const woofioolStates: WOOFiTokenState[] = []

  for (let i = 0; i < poolStatesLength; ++i) {
    const asset = tokensArray[stream.uint24()] as RToken
    const router = stream.address()
    const price = stream.bigUInt()
    const spread = stream.bigUInt()
    const coeff = stream.bigUInt()
    const woFeasible = stream.uint8() > 0
    const reserve = stream.bigUInt()
    const feeRate = stream.bigUInt()
    const maxGamma = stream.bigUInt()
    const maxNotionalSwap = stream.bigUInt()
    const capBal = stream.bigUInt()
    woofioolStates.push({
      token: asset,
      router,
      price,
      spread,
      coeff,
      woFeasible,
      reserve,
      maxGamma,
      feeRate,
      capBal,
      maxNotionalSwap,
    })
  }

  return new WoofiPoolCore(
    portal,
    router,
    quoteToken,
    feeReceiver,
    woofioolStates,
  )
}

function readCurveV2RPool(
  stream: BinReadStream,
  tokensArray: RToken[],
): CurveV2RPool {
  const address = stream.address()
  const token0 = tokensArray[stream.uint24()] as RToken
  const token1 = tokensArray[stream.uint24()] as RToken
  const reserve0 = stream.bigUInt()
  const reserve1 = stream.bigUInt()
  const D = stream.bigUInt()
  const priceScale = stream.bigUInt()
  const midFee = stream.bigUInt()
  const outFee = stream.bigUInt()
  const feeGamma = stream.bigUInt()
  const initialAGamma = stream.bigUInt()
  const futureAGamma = stream.bigUInt()
  const initialAGammaTime = stream.bigUInt()
  const futureAGammaTime = stream.bigUInt()
  const swapGasCostBuy = stream.uint24()
  const swapGasCostSell = stream.uint24()

  return new CurveV2RPool(
    address,
    token0,
    token1,
    reserve0,
    reserve1,
    D,
    priceScale,
    midFee,
    outFee,
    feeGamma,
    initialAGamma,
    futureAGamma,
    initialAGammaTime,
    futureAGammaTime,
    swapGasCostBuy,
    swapGasCostSell,
  )
}

function readKHypePool(
  stream: BinReadStream,
  tokensArray: RToken[],
): KhypeRPool {
  const address = stream.address()
  const token0 = tokensArray[stream.uint24()] as RToken
  const token1 = tokensArray[stream.uint24()] as RToken

  const totalStaked = stream.bigUInt()
  const tokenSupply = stream.bigUInt()
  const totalClaimed = stream.bigUInt()
  const minStakeAmount = stream.bigUInt()
  const maxStakeAmount = stream.bigUInt()
  const totalSlashing = stream.bigUInt()
  const totalRewards = stream.bigUInt()

  return new KhypeRPool(
    address,
    token0,
    token1,
    totalStaked,
    tokenSupply,
    totalClaimed,
    minStakeAmount,
    maxStakeAmount,
    totalSlashing,
    totalRewards,
  )
}

function readLHypePool(
  stream: BinReadStream,
  tokensArray: RToken[],
): LHypeRPool {
  const address = stream.address()
  const token0 = tokensArray[stream.uint24()] as RToken
  const token1 = tokensArray[stream.uint24()] as RToken

  const accountantExchangeRate = stream.bigUInt()
  const exchangeRateInQuoteDecimals = stream.bigUInt()
  const isPeggedToBase = stream.uint8() > 0

  return new LHypeRPool(address, token0, token1, accountantExchangeRate, {
    exchangeRateInQuoteDecimals,
    isPeggedToBase,
  })
}

function readSTHypePool(
  stream: BinReadStream,
  tokensArray: RToken[],
): StHypeRPool {
  const stakingManager = stream.address()
  const token0 = tokensArray[stream.uint24()] as RToken
  const token1 = tokensArray[stream.uint24()] as RToken

  return new StHypeRPool(stakingManager, token0, token1)
}

function readHyperBeatStablePool(
  stream: BinReadStream,
  tokensArray: RToken[],
): HyperBeatUSDTVaultRPool {
  const vault = stream.address()
  const redemptionVault = stream.address()
  const token0 = tokensArray[stream.uint24()] as RToken
  const token1 = tokensArray[stream.uint24()] as RToken

  const mTokenDataAddress = stream.address()
  const dataFeed = stream.address()
  const stable = stream.uint8() > 0
  const price = stream.bigUInt()
  const mTokenPrice = stream.bigUInt()
  const instantFee = stream.bigUInt()
  const instantFeeRedeem = stream.bigUInt()
  const minAmount = stream.bigUInt()
  const minAmountRedeem = stream.bigUInt()
  const supportsRedeem = stream.uint8() > 0

  return new HyperBeatUSDTVaultRPool(
    vault,
    redemptionVault,
    token0,
    token1,
    mTokenDataAddress,
    dataFeed,
    stable,
    price,
    mTokenPrice,
    instantFee,
    instantFeeRedeem,
    minAmount,
    minAmountRedeem,
    supportsRedeem,
  )
}

function readHyperBrickRPool(
  stream: BinReadStream,
  tokensArray: RToken[],
): { pool: HyperBrickRPool; lfjVersion: number } {
  const lfjVersion = stream.uint8()
  const address = stream.address()
  const router = stream.address()
  const token0 = tokensArray[stream.uint24()] as RToken
  const token1 = tokensArray[stream.uint24()] as RToken
  const reserve0 = stream.bigUInt()
  const reserve1 = stream.bigUInt()
  const activeId = stream.uint64()
  const binStep = stream.uint64()
  const baseFactorBps = stream.bigUInt()
  const isValidPairX = stream.uint8() > 0
  const isValidPairY = stream.uint8() > 0
  const buyGasCost = stream.uint24()
  const sellGasCost = stream.uint24()

  const binFMaplength = stream.uint32()
  const binBMaplength = stream.uint32()

  const deserializedBinFObj: Record<
    number,
    Record<number, bigint | number>
  > = {}

  const deserializedBinBObj: Record<
    number,
    Record<number, bigint | number>
  > = {}

  for (let i = 0; i < binFMaplength; ++i) {
    const mapKey = stream.uint64()
    const numKeyValuePairs = stream.uint64()
    const deserializedMapping: Record<string, bigint | number> = {}

    for (let j = 0; j < numKeyValuePairs; ++j) {
      const key = stream.str16()
      const value =
        j === 0 || j === 4 || j === 5 ? stream.uint64() : stream.bigUInt()
      deserializedMapping[key] = value
    }

    deserializedBinFObj[mapKey] = deserializedMapping
  }

  for (let i = 0; i < binBMaplength; ++i) {
    const mapKey = stream.uint64()
    const numKeyValuePairs = stream.uint64()
    const deserializedMapping: Record<string, bigint | number> = {}

    for (let j = 0; j < numKeyValuePairs; ++j) {
      const key = stream.str16()
      const value =
        j === 0 || j === 4 || j === 5 ? stream.uint64() : stream.bigUInt()
      deserializedMapping[key] = value
    }

    deserializedBinBObj[mapKey] = deserializedMapping
  }

  return {
    pool: new HyperBrickRPool(
      address,
      router,
      token0,
      token1,
      reserve0,
      reserve1,
      activeId,
      binStep,
      baseFactorBps,
      isValidPairX,
      isValidPairY,
      deserializedBinFObj as BinMap,
      deserializedBinBObj as BinMap,
      buyGasCost,
      sellGasCost,
    ),
    lfjVersion,
  }
}

function readBalV3StablePoolCore(
  stream: BinReadStream,
  tokensArray: RToken[],
): BalV3StablePoolCore {
  const vault = stream.address()
  const aggregatorRouter = stream.address()
  const poolAddress = stream.address()

  const tokensLength = stream.uint24()
  const tokens: RToken[] = []
  for (let i = 0; i < tokensLength; ++i) {
    tokens.push(tokensArray[stream.uint24()] as RToken)
  }
  const fee = stream.bigUInt()

  const reservesLength = stream.uint24()
  const reserves: bigint[] = []
  for (let i = 0; i < reservesLength; ++i) {
    reserves.push(stream.bigUInt())
  }

  const ampPrecision = stream.bigUInt()
  const startAmplificationValue = stream.bigUInt()
  const endAmplificationValue = stream.bigUInt()
  const startAmplificationChangeTime = stream.bigUInt()
  const endAmplificationChangeTime = stream.bigUInt()

  const tokenRatesProvidersLength = stream.uint24()
  const tokenRatesProviders: Address[] = []
  for (let i = 0; i < tokenRatesProvidersLength; ++i) {
    tokenRatesProviders.push(stream.address())
  }

  const tokenRatesLength = stream.uint24()
  const tokenRates: bigint[] = []
  for (let i = 0; i < tokenRatesLength; ++i) {
    tokenRates.push(stream.bigUInt())
  }
  const invariant = stream.bigInt()
  const maxSurgeFeePercentage = stream.bigInt()
  const surgeThresholdPercentage = stream.bigInt()

  const core = new BalV3StablePoolCore({
    vault,
    aggregatorRouter,
    poolAddress,
    tokens,
    fee,
    reserves,
    ampPrecision,
    startAmplificationValue,
    endAmplificationValue,
    startAmplificationChangeTime,
    endAmplificationChangeTime,
    tokenRatesProviders,
    tokenRates,
    invariant,
    maxSurgeFeePercentage,
    surgeThresholdPercentage,
  })

  return core
}

function readBurveMultiPool(
  stream: BinReadStream,
  tokensArray: RToken[],
): MultiPool {
  const address = stream.address()

  // Read tokens
  const tokensLength = stream.uint24()
  const tokens: RToken[] = []
  for (let i = 0; i < tokensLength; ++i) {
    tokens.push(tokensArray[stream.uint24()] as RToken)
  }

  // Read vaults
  const vaultsLength = stream.uint24()
  const vaults: VaultMetadata[] = []
  for (let i = 0; i < vaultsLength; ++i) {
    vaults.push({
      address: stream.address() as Address,
      totalAssets: stream.bigUInt(),
      dolomiteMarketId: stream.bigUInt(),
      hasWithdrawLimit: stream.uint8() > 0,
    })
  }

  // Read es (efficiency factors)
  const esLength = stream.uint24()
  const es: bigint[] = []
  for (let i = 0; i < esLength; ++i) {
    es.push(stream.bigInt())
  }

  // Read taxes (2D array)
  const taxesRows = stream.uint24()
  const taxesCols = stream.uint24()
  const taxes: number[][] = []
  for (let i = 0; i < taxesRows; ++i) {
    const row: number[] = []
    for (let j = 0; j < taxesCols; ++j) {
      row.push(stream.uint64() / 10 ** 8)
    }
    taxes.push(row)
  }

  // Read closures
  const closuresCount = stream.uint24()
  const closures: Omit<ClosureConstructorParams, 'multiPool'>[] = []
  for (let i = 0; i < closuresCount; ++i) {
    const cid = stream.uint32()
    const balancesLength = stream.uint24()
    const balances: bigint[] = []
    for (let j = 0; j < balancesLength; ++j) {
      balances.push(stream.bigUInt())
    }
    const target = stream.bigUInt()
    closures.push({
      cid,
      balances: balances as BurveBalances,
      target,
    })
  }

  const blackListedClosuresCount = stream.uint24()
  const blackListedClosures: Set<number> = new Set<number>()
  for (let i = 0; i < blackListedClosuresCount; ++i) {
    blackListedClosures.add(stream.uint32())
  }

  // Create the MultiPool
  return new MultiPool({
    metadata: {
      address: address as Address,
      tokens,
      vaults,
    },
    adjustor: new DecimalAdjustor(),
    es,
    taxes,
    closures,
    blackListedClosures,
  })
}

function readBlueberryRPool(
  stream: BinReadStream,
  tokensArray: RToken[],
): BlueberryRPool {
  const router = stream.address()
  const token0 = tokensArray[stream.uint24()]
  const token1 = tokensArray[stream.uint24()]
  const rate = stream.float64()
  const maxRedeemable = stream.bigUInt()
  const minDeposit = stream.bigUInt()
  return new BlueberryRPool(
    router,
    token0,
    token1,
    rate,
    maxRedeemable,
    minDeposit,
  )
}

function readBoringVaultRPool(
  stream: BinReadStream,
  tokensArray: RToken[],
): BoringVaultRPool {
  const token0 = tokensArray[stream.uint24()]
  const token1 = tokensArray[stream.uint24()]
  const quoteRate = stream.float64()
  const depositGasEstimate = stream.uint24()
  return new BoringVaultRPool(token0, token1, quoteRate, depositGasEstimate)
}

function readLiquidCoreRPool(
  stream: BinReadStream,
  tokensArray: RToken[],
): LiquidCoreRPool {
  const chainId = stream.uint24()
  const address = stream.address()
  const token0 = tokensArray[stream.uint24()] as RToken
  const token1 = tokensArray[stream.uint24()] as RToken
  const quotesLength = stream.uint24()
  const quotes: LiquidCoreQuote[] = []
  for (let i = 0; i < quotesLength; ++i) {
    quotes.push({
      amountIn: stream.bigUInt(),
      amountOut: stream.bigUInt(),
    })
  }
  // Read but don't use - gas costs are set in constructor via routeGasEstimates
  stream.uint24() // swapGasCostBuy
  stream.uint24() // swapGasCostSell
  return new LiquidCoreRPool(
    chainId as LiquidCoreChainId,
    address,
    token0,
    token1,
    quotes,
  )
}

function readBalV3WeightedPoolCore(
  stream: BinReadStream,
  tokensArray: RToken[],
): BalV3WeightedPoolCore {
  const vault = stream.address()
  const aggregatorRouter = stream.address()
  const poolAddress = stream.address()

  const tokensLength = stream.uint24()
  const tokens: RToken[] = []
  for (let i = 0; i < tokensLength; ++i) {
    tokens.push(tokensArray[stream.uint24()] as RToken)
  }
  const fee = stream.bigUInt()

  const reservesLength = stream.uint24()
  const reserves: bigint[] = []
  for (let i = 0; i < reservesLength; ++i) {
    reserves.push(stream.bigUInt())
  }

  const tokenWeightsLength = stream.uint24()
  const tokenWeights: bigint[] = []
  for (let i = 0; i < tokenWeightsLength; ++i) {
    tokenWeights.push(stream.bigUInt())
  }

  const tokenRatesLength = stream.uint24()
  const tokenRates: bigint[] = []
  for (let i = 0; i < tokenRatesLength; ++i) {
    tokenRates.push(stream.bigUInt())
  }

  const core = new BalV3WeightedPoolCore({
    vault,
    aggregatorRouter,
    poolAddress,
    tokens,
    fee,
    reserves,
    normalizedWeights: tokenWeights,
    tokenRates,
  })

  return core
}

export function comparePoolArrays(
  poolsA: PoolCode[],
  poolsB: PoolCode[],
): boolean {
  let res = true
  const poolsAMap = new Map<string, PoolCode>()
  poolsA.forEach((p) => {
    poolsAMap.set(p.pool.uniqueID(), p)
  })
  const poolsBMap = new Map<string, PoolCode>()
  poolsB.forEach((p) => {
    poolsBMap.set(p.pool.uniqueID(), p)
  })

  Array.from(poolsAMap.values()).forEach((pA) => {
    const pB = poolsBMap.get(pA.pool.uniqueID())
    if (pB === undefined) {
      logger.info(`Set 2 has no pool ${pA.pool.uniqueID()}`)
      res = false
    } else res = comparePools(pA, pB) && res
  })

  Array.from(poolsBMap.values()).forEach((pB) => {
    const pA = poolsAMap.get(pB.pool.uniqueID())
    if (pA === undefined) {
      logger.info(`Set 1 has no pool ${pB.pool.uniqueID()}`)
      res = false
    }
  })
  return res
}

function comparePools(poolsA: PoolCode, poolsB: PoolCode): boolean {
  let res = cmpObj(
    poolsA,
    poolsB,
    ['liquidityProvider', 'poolName'],
    `Pool ${poolsA.pool.uniqueID()} mismatch`,
  )
  if (
    poolsA instanceof ConstantProductPoolCode &&
    poolsB instanceof ConstantProductPoolCode
  ) {
    res = compareConstantProductRPool(poolsA.pool, poolsB.pool)
  } else if (
    poolsA instanceof UniV3PoolCode &&
    poolsB instanceof UniV3PoolCode
  ) {
    res = compareUniV3Pool(poolsA.pool, poolsB.pool)
  } else if (
    poolsA instanceof NativeWrapBridgePoolCode &&
    poolsB instanceof NativeWrapBridgePoolCode
  ) {
    res = compareBridgeUnlimited(poolsA.pool, poolsB.pool)
  } else {
    logger.info('Unknown pool type')
  }
  return res
}

function compareConstantProductRPool(
  poolA: ConstantProductRPool,
  poolB: ConstantProductRPool,
): boolean {
  let res = cmpObj(
    poolA,
    poolB,
    ['address', 'fee', 'reserve0', 'reserve1'],
    `ConstantProductRPool ${poolA.address} mismatch`,
  )
  res = compareTokens(poolA.token0, poolB.token0, poolA.uniqueID()) && res
  res = compareTokens(poolA.token1, poolB.token1, poolA.uniqueID()) && res
  return res
}

function compareUniV3Pool(poolA: UniV3Pool, poolB: UniV3Pool): boolean {
  let res = cmpObj(
    poolA,
    poolB,
    [
      'address',
      'fee',
      'reserve0',
      'reserve1',
      'nearestTick',
      'liquidity',
      'sqrtPriceX96',
    ],
    `UniV3Pool ${poolA.address} mismatch`,
  )
  res = compareTokens(poolA.token0, poolB.token0, poolA.uniqueID()) && res
  res = compareTokens(poolA.token1, poolB.token1, poolA.uniqueID()) && res
  res =
    cmpArrObj(
      poolA.ticks,
      poolB.ticks,
      ['index', 'DLiquidity'],
      `UniV3Pool ${poolA.address} mismatch ticks`,
    ) && res
  return res
}

function compareBridgeUnlimited(
  poolA: BridgeUnlimited,
  poolB: BridgeUnlimited,
): boolean {
  let res = cmpObj(
    poolA,
    poolB,
    ['address', 'fee'],
    `BridgeUnlimited ${poolA.address} mismatch`,
  )
  res = compareTokens(poolA.token0, poolB.token0, poolA.uniqueID()) && res
  res = compareTokens(poolA.token1, poolB.token1, poolA.uniqueID()) && res
  return res
}

function compareTokens(
  tokenA: RToken,
  tokenB: RToken,
  poolID: string,
): boolean {
  return cmpObj(
    tokenA,
    tokenB,
    ['address', 'decimals'],
    `Pool ${poolID} tokens mismatch`,
  )
}

function cmpVal<T>(valA: T, valB: T, err: string): boolean {
  if (valA !== valB) {
    logger.info(`<!!> ${err} ${valA} != ${valB}`)
    return false
  }
  return true
}

function cmpObj(
  // biome-ignore lint/suspicious/noExplicitAny: specific helper code
  A: Record<string, any>,
  // biome-ignore lint/suspicious/noExplicitAny: specific helper code
  B: Record<string, any>,
  fields: string[],
  err: string,
): boolean {
  let res = true
  fields.forEach((f) => {
    res = cmpVal(A[f], B[f], `${err} ${f}`) && res
  })
  return res
}

// biome-ignore lint/suspicious/noExplicitAny: test code
function cmpArrObj<T extends Record<string, any>>(
  A: T[],
  B: T[],
  fields: string[],
  err: string,
): boolean {
  let res = cmpVal(A.length, B.length, `${err} length`)
  if (!res) return res
  A.forEach((m, i) => {
    res = cmpObj(m, B[i] as T, fields, `${err} ${i}`) && res
  })
  return res
}

export function testPoolSerialization(
  poolsA: PoolCode[],
  blockNumber: number,
  gasPrice: number,
  existedTokens?: (a: string) => Token | undefined,
): boolean {
  const t0 = performance.now()
  const data = serializePoolsBinary(poolsA, blockNumber, gasPrice)
  const t1 = performance.now()
  const { pools: poolsB } = deserializePoolsBinary(data, 0, existedTokens)
  const t2 = performance.now()
  logger.info('Bin Pool (de)serialilization', poolsA.length, t1 - t0, t2 - t1)
  return comparePoolArrays(poolsA, poolsB)
}
