import type { Hash, Hex } from 'viem'
import type { arbitrum, arbitrumSepolia } from 'viem/chains'
import type { Token } from '@/api/ob-api/types'
import type { SupportedChainIds } from '@/config/env'

export enum TokenAmountControlTypes {
  Pay = 'pay',
  Receive = 'receive',
}

export type TimeFrame = 'hour' | 'day' | 'week' | 'month' | 'year'

export type Route = {
  poolFee: number
  tokenFrom: number
  tokenTo: number
  share: number
  liquidityProvider: string
}

export type PriceData = {
  balance: string | undefined
  usdBalance: number | undefined
}

export type TransactionStatus = 'success' | 'error' | 'pending'

export type ErrorType = 'apiError' | 'warning' | 'error'

export type ToastType =
  | TransactionStatus
  | ErrorType
  | 'notification'
  | 'tokenNotification'

export type SocialMedia = 'twitter' | 'discord' | 'github'

export type TxSpeed = 'slow' | 'average' | 'fast'

export type Signature = {
  //// r,s,v the components of the EIP-712 signature that proves the owner’s consent
  r: Hex
  s: Hex
  v: number
}

export type PermitSignature = Signature & {
  value: bigint
  deadline: bigint
}

export type PermitSignatureReqFormat = Signature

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

export type DomainReqFormat = {
  name: string
  chainId: number
  verifyingContract: string
  version: string
}

export type PermitMessageReqFormat = {
  owner: string
  spender: string
  value: string
  nonce: string
  deadline: string
}

export type PermitData = {
  signatureHash: Hex
  permit: PermitSignature
  domain: Domain
  message: PermitMessage
}

export type PermitReqFormat = {
  permit: PermitSignatureReqFormat
  domain: DomainReqFormat
  message: PermitMessageReqFormat
}

export type SignPermitProps = {
  contractAddress: Hex
  erc20Name: string
  ownerAddress: Hex
  spenderAddress: Hex
  deadline: bigint
  chainId: number
  permitVersion?: string
  nonce: bigint
}

export type Eip2612Props = SignPermitProps & {
  value: bigint
}

export type FootLink = {
  text: string
  subText: string
  link: string
}

export type NotificationBannerType = {
  id?: number
  header: string | null
  message: string
  visible: boolean
}

export type Competitor = {
  source: string
  amountOut: bigint
}

export type SwapReceipt = {
  fromToken?: Token
  fromTokenAmount?: bigint
  toToken?: Token
  toTokenAmount?: bigint
  hash?: Hash
  screenshot?: string | undefined
  competitors?: Competitor[]
  isPending?: boolean
  isConfirmed?: boolean
}

export type PriceDiff = { source: string; usdPriceDiff: number }

export type Step = {
  name: string
  subSteps?: string[]
}

export type AllowedChainID =
  | SupportedChainIds
  | typeof arbitrumSepolia.id
  | typeof arbitrum.id

export type ToastObj = {
  id: string
  dismiss: () => void
  update: (props: any) => void
}

export type Rpc = { name: string; url: string }

export enum AppTheme {
  BERACHAIN = 'berachain',
  HYPERLIQUID = 'hyperliquid',
}

export type AggregatorQuote = {
  timestamp: number
  quote: any
}

export type StreamAggregatorQuote = {
  aggregator: string
  quote: any
  timestamp: number
}

export type LinkNotification = {
  href: string
  text: string
}
