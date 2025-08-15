import { logger } from '@oogabooga/core/logger'
import {
  deserializePoolsBinary,
  LIQUIDITY_PROVIDERS_BY_CHAIN,
  type MultiRouteOB,
  makeAPIOBObjectFull,
  NativeWrapProvider,
  type PoolCode,
  Router,
  Token,
  USDC,
} from '@oogabooga/graph'
import { OB_EXECUTOR_ADDRESS, OB_ROUTER_ADDRESS } from '@oogabooga/graph/config'
import { RouteStatus, type RPool } from '@oogabooga/graph/tines'
import { formatEther, parseUnits } from 'viem'
import { workerSwap } from '../src'

const CHAIN_ID = 80094
const TOKEN_IN = USDC[CHAIN_ID]
const TOKEN_OUT = new Token({
  address: '0x2CeC7f1ac87F5345ced3D6c74BBB61bfAE231Ffb',
  decimals: 18,
  name: 'STBGT',
  symbol: 'STBGT',
  chainId: '80094',
})
const AMOUNT_IN = parseUnits('1000000', TOKEN_IN.decimals)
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
    routerConfig: {
      blacklistPools: [],
      newPricing: false,
      // gasLimit: {
      //   beforeMargin: 1_850_000,
      //   hardLimit: 2_000_000,
      // },
      gasMargin: 40,
    },
    tokenIn: TOKEN_IN,
    tokenOut: TOKEN_OUT,
    liquidityProviders: Object.values(
      LIQUIDITY_PROVIDERS_BY_CHAIN[CHAIN_ID],
    ).filter(
      (x) => x !== 'WooFi' && x !== 'Nabla',
      // && x !== 'BeraswapComposableStable'
    ),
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
        blacklistPools: [],
        gasMargin: 40,
        newPricing: false,
      },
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
