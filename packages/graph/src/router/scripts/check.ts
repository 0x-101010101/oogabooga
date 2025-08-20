import https from 'node:https'
import { zeroAddress } from 'viem'
import type { ChainId } from '../../chain/index.js'
import type { RouterConfig } from '../../config/router-config-types.js'
import type { Token, Type } from '../../currency/index.js'
import type { MultiRoute } from '../../tines/index.js'
import type { DataFetcher } from '../data-fetcher.js'
import type { ChainLiquidityProviders } from '../liquidity-providers/LiquidityProvider.js'
import { Router } from '../router.js'

async function getAPIObject(
  url: string,
  data: Record<string, string | number | undefined>,
): Promise<object> {
  const params = Object.keys(data)
    .map((k) => (data[k] !== undefined ? `${k}=${data[k]}` : undefined))
    .filter((k) => k !== undefined)
    .join('&')
  const urlWithParams = `${url}?${params}`

  return new Promise((result, reject) => {
    https
      .get(urlWithParams, (res) => {
        let out = ''
        res.on('data', (chunk) => {
          out += chunk
        })
        res.on('end', () => {
          const r = JSON.parse(out)
          if (r.statusCode !== undefined && r.statusCode !== 200) reject(r)
          else result(r)
        })
      })
      .on('error', (err) => {
        reject(JSON.parse(err.message))
      })
  })
}

export async function quote1InchV5(
  chainId: ChainId,
  fromTokenAddress: string,
  toTokenAddress: string,
  amount: string,
  gasPrice: number,
  providers?: ChainLiquidityProviders<ChainId>[],
): Promise<string> {
  const protocolWhiteList = providers
    ? getProtocols(providers, chainId)
    : undefined
  const resp = (await getAPIObject(
    `https://api.1inch.io/v5.0/${chainId}/quote`,
    {
      fromTokenAddress,
      toTokenAddress,
      amount,
      gasPrice,
      protocolWhiteList,
    },
  )) as { toTokenAmount: string }
  return resp.toTokenAmount
}

async function quote1InchV1_4(
  chainId: ChainId,
  fromTokenAddress: string,
  toTokenAddress: string,
  amount: string,
  gasPrice: number,
  providers?: ChainLiquidityProviders<ChainId>[],
): Promise<string> {
  const protocolWhiteList = providers
    ? getProtocols(providers, chainId)
    : undefined
  const resp = (await getAPIObject(
    `https://pathfinder.1inch.io/v1.4/chain/${chainId}/router/v5/quotes`,
    {
      fromTokenAddress,
      toTokenAddress,
      amount,
      gasPrice,
      protocolWhiteList,
      preset: 'maxReturnResult',
    },
  )) as { bestResult: { toTokenAmount: string } }
  return resp.bestResult.toTokenAmount
}

interface Environment {
  chainId: ChainId
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  // provider: any
  dataFetcher: DataFetcher
}

async function route(
  env: Environment,
  from: Type,
  to: Type,
  amount: string,
  routerConfig: RouterConfig,
  gasPrice: number,
  providers?: ChainLiquidityProviders<ChainId>[],
): Promise<MultiRoute> {
  return Router.findBestRoute(
    env.dataFetcher.getCurrentPoolCodeMap(from, to),
    env.chainId,
    from,
    BigInt(amount),
    to,
    gasPrice,
    routerConfig,
    providers,
  )
}

function getProtocol(_lp: ChainLiquidityProviders<ChainId>, _chainId: ChainId) {
  // let prefix
  // switch (chainId) {
  //   case ChainId.ETHEREUM:
  //     prefix = ''
  //     break
  //   case ChainId.POLYGON:
  //     prefix = 'POLYGON_'
  //     break
  //   default:
  //     throw new Error(`Unsupported network: ${chainId}`)
  // }
  // switch (lp) {
  //   // case LiquidityProviders.QuickSwap:
  //   //   return `${prefix}QUICKSWAP`
  //   // case LiquidityProviders.Trident:
  //   //   return `${prefix}TRIDENT`
  //   // case LiquidityProviders.UniswapV2:
  //   //   return `${prefix}UNISWAP_V2`
  //   default:
  //     return 'Unknown protocol'
  // }
}

function getProtocols(
  lp: ChainLiquidityProviders<ChainId>[],
  chainId: ChainId,
): string {
  return lp.map((l) => getProtocol(l, chainId)).join(',')
}

export async function test(
  env: Environment,
  from: Type,
  to: Type,
  amount: string,
  gasPrice: number,
  routerConfig: RouterConfig,
  providers?: ChainLiquidityProviders<ChainId>[],
) {
  const fromAddress = from.isNative ? zeroAddress : (from as Token).address
  const toAddress = to.isNative ? zeroAddress : (to as Token).address
  const [
    // res1,
    res2,
    res3,
  ] = await Promise.all([
    // quote1InchV5(env.chainId, fromAddress, toAddress, amount, gasPrice, providers), // NOTE: trident not supported in v5
    quote1InchV1_4(
      env.chainId,
      fromAddress,
      toAddress,
      amount,
      gasPrice,
      providers,
    ),
    route(env, from, to, amount, routerConfig, gasPrice, providers),
  ])
  return [Number.parseInt(res2, 10), res3.amountOut]
}
