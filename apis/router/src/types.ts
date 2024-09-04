import type { Address } from 'viem'
import type { app } from './index'

export enum TokenAmountControlTypes {
  Pay = 'pay',
  Receive = 'receive',
}

export interface Token {
  chainId: number
  decimals: number
  symbol: string
  name: string
  id: string
  isNative: boolean
  isToken: boolean
  tokenURI: string
  address: Address
}
export interface Route {
  poolAddress: string
  poolType: string
  poolName: string
  poolFee: number
  tokenFrom: number
  tokenTo: number
  share: number
  assumedAmountIn: string
  assumedAmountOut: string
}

export interface RouteProcessorArgs {
  tokenIn: string
  amountIn: string
  tokenOut: string
  amountOutMin: string
  to: string
  routeCode: string
  txdata: string
  value?: string
}

export type PriceData = {
  balance: string | undefined
  usdBalance: number | undefined
}

export type TransactionStatus = 'success' | 'error' | 'pending'

export type ErrorType = 'apiError'

export type SocialMedia = 'twitter' | 'medium' | 'discord'

export type FootLink = {
  text: string
  subText: string
  link: string
}

export type RouterAPI = typeof app
