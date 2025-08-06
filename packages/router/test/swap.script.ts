import { logger } from '@oogabooga/core/logger'
import {
  deserializePoolsBinary,
  HONEY,
  LIQUIDITY_PROVIDERS_BY_CHAIN,
  type MultiRouteOB,
  makeAPIOBObjectFull,
  NativeWrapProvider,
  type PoolCode,
  Router,
  WBERA,
} from '@oogabooga/graph'
import { OB_EXECUTOR_ADDRESS, OB_ROUTER_ADDRESS } from '@oogabooga/graph/config'
import { RouteStatus, type RPool } from '@oogabooga/graph/tines'
import { formatEther, parseEther } from 'viem'
import { workerSwap } from '../src'

const CHAIN_ID = 80094
const TOKEN_IN = WBERA[CHAIN_ID]
const TOKEN_OUT = HONEY[CHAIN_ID]
const AMOUNT_IN = parseEther('10000')
const TO = '0x24acD39c91ef16FA810D20883D80078FEc969E4B'

async function test() {
  logger.init('test', CHAIN_ID.toString(), '', '')

  const arrayBuffer = await Bun.file('./pools-80094.bin').arrayBuffer()
  const data = new Uint8Array(arrayBuffer)

  const start = performance.now()
  const result = workerSwap({
    chainId: CHAIN_ID,
    deserializedPools: data,
    gasPrice: 1039260,
    amountIn: AMOUNT_IN,
    enableCompetitorFee: false,
    routerConfig: {
      blacklistPools: [],
      newPricing: false,
      gasLimit: {
        beforeMargin: 1_850_000,
        hardLimit: 2_000_000,
      },
      gasMargin: 40,
    },
    tokenIn: TOKEN_IN,
    tokenOut: TOKEN_OUT,
    liquidityProviders: Object.values(
      LIQUIDITY_PROVIDERS_BY_CHAIN[CHAIN_ID],
    ).filter((x) => x !== 'WooFi' && x !== 'BrownFiV2'),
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
    }),
    OB_ROUTER_ADDRESS[CHAIN_ID],
  )

  if (final.status === RouteStatus.NoWay) {
    throw new Error('No way')
  }

  console.log('============================================')
  console.log(
    final.status,
    formatEther(BigInt(final.routeMetadata.assumedAmountOut)),
  )
  console.log('Time', end - start)
}

test()
