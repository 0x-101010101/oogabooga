import { logger } from '@oogabooga/core/logger'
import {
  deserializePoolsBinary,
  K_HYPE,
  LIQUIDITY_PROVIDERS_BY_CHAIN,
  type MultiRouteOB,
  makeAPIOBObjectFull,
  NativeWrapProvider,
  type PoolCode,
  Router,
  USDT0,
  USDT0_ADDRESS,
} from '@oogabooga/graph'
import { OB_EXECUTOR_ADDRESS, OB_ROUTER_ADDRESS } from '@oogabooga/graph/config'
import type { PricingMode, RPool } from '@oogabooga/graph/tines'
import { formatUnits, parseUnits } from 'viem'
import { workerSwap } from '../src'

const CHAIN_ID = 999
const TOKEN_IN = K_HYPE[CHAIN_ID]
const TOKEN_OUT = USDT0[CHAIN_ID]
const AMOUNT_IN = parseUnits('1000', TOKEN_IN.decimals)
const TO = '0x24acD39c91ef16FA810D20883D80078FEc969E4B'
const pricingMode = (process.env['PRICING'] as PricingMode) ?? 'stable-enhanced'

async function test() {
  logger.init('test', CHAIN_ID.toString(), '', '')

  const arrayBuffer = await Bun.file('./pools-999.bin').arrayBuffer()
  const data = new Uint8Array(arrayBuffer)

  const start = performance.now()
  const result = workerSwap({
    chainId: CHAIN_ID,
    deserializedPools: data,
    gasPrice: 1039260,
    amountIn: AMOUNT_IN,
    routerConfig: {
      useAllTokenAsBase: true,
      blacklistPools: [],
      pricingMode: pricingMode,
      // pricingMode: 'stable',
      // gasLimit: {
      //   beforeMargin: 1_850_000,
      //   hardLimit: 2_000_000,
      // },
      poolLiquidityFilter: {
        minLiquidityUSD: 1000,
        stablePricingBase: USDT0_ADDRESS[CHAIN_ID],
      },
      gasMargin: 40,
    },
    tokenIn: TOKEN_IN,
    tokenOut: TOKEN_OUT,
    liquidityProviders: Object.values(
      LIQUIDITY_PROVIDERS_BY_CHAIN[CHAIN_ID],
    ).filter(
      (x) => x !== 'WooFi',
      // && x !== 'BeraswapComposableStable'
    ),
    // obFlow: 120,
  })
  const end = performance.now()

  console.log('Swap finished')

  const route = {
    ...result.route,
    legs: JSON.parse(result.route.legs),
  } as MultiRouteOB

  const { pools } = deserializePoolsBinary(data)
  const poolsWithNativeProvider = pools.concat(
    new NativeWrapProvider(TOKEN_IN.chainId).getCurrentPoolList(),
  )
  const poolCodesMap = new Map<string, PoolCode<RPool>>(
    poolsWithNativeProvider.map((pool) => [pool.pool.uniqueID(), pool]),
  )

  const final = makeAPIOBObjectFull(
    route,
    result.bestCompetitorAmountOut,
    result.competitors,
    Router.routeProcessorOBParams({
      poolCodesMap,
      route,
      fromToken: TOKEN_IN,
      toToken: TOKEN_OUT,
      to: TO,
      executor: OB_EXECUTOR_ADDRESS[CHAIN_ID],
      maxSlippage: 0.001,
      referralCode: 0,
      competitors: result.competitors,
      routerConfig: {
        useAllTokenAsBase: true,
        blacklistPools: [],
        gasMargin: 40,
        pricingMode: 'optimal',
        poolLiquidityFilter: {
          minLiquidityUSD: 1000,
          stablePricingBase: USDT0_ADDRESS[CHAIN_ID],
        },
      },
    }),
    OB_ROUTER_ADDRESS[CHAIN_ID],
  )

  if (final.status === 'NoWay') {
    throw new Error('No way')
  }

  console.log('============================================')
  console.log(
    final.status,
    formatUnits(
      BigInt(final.routeMetadata.assumedAmountOut),
      TOKEN_OUT.decimals,
    ),
    final.routeMetadata.priceImpact,
    pricingMode,
  )
  console.log('Time', end - start)
}

test()
