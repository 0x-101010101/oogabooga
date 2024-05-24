import { Address, Hex } from 'viem'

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

export type PermitSignature = {
  //// r,s,v the components of the EIP-712 signature that proves the owner’s consent
  r: Hex
  s: Hex
  v: number
  // value: bigint
  // deadline: bigint
}

export type Domain = {
  name: string
  chainId: number
  verifyingContract: Hex
  version: string
}

export type PermitMessage = {
  owner: Hex
  spender: Hex
  value: bigint
  nonce: bigint
  deadline: bigint
}

export type PermitReqData = {
  permit: PermitSignature
  domain: Domain
  message: PermitMessage
}

export type FootLink = {
  text: string
  subText: string
  link: string
}
