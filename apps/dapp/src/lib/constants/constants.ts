import { hyperEvm } from '@oogabooga/core'
import { zeroAddress } from 'viem'
import { arbitrum, arbitrumSepolia, berachain } from 'viem/chains'
import type { Token } from '@/api/ob-api/types'
import type { TabItem } from '@/components/swap-settings/tabs/settings-tabs'
import { DEFAULT_CHAIN_ID } from '@/config/env'
import {
  type ErrorType,
  type FootLink,
  type SocialMedia,
  TokenAmountControlTypes,
  type TransactionStatus,
} from '@/lib/types'

export const HIGH_PRICE_IMPACT_VALUE = 0.05

export const TOKEN_AMOUNT_CONTROL_LABELS: Record<
  TokenAmountControlTypes,
  string
> = {
  [TokenAmountControlTypes.Pay]: 'Pay',
  [TokenAmountControlTypes.Receive]: 'Receive',
}
export const TOKEN_AMOUNT_CONTROL_STYLED_FIELD_NAMES: Record<
  TokenAmountControlTypes,
  'fromTokenStyledAmount' | 'toTokenStyledAmount'
> = {
  [TokenAmountControlTypes.Pay]: 'fromTokenStyledAmount',
  [TokenAmountControlTypes.Receive]: 'toTokenStyledAmount',
}

export const TOKEN_AMOUNT_CONTROL_FIELD_NAMES: Record<
  TokenAmountControlTypes,
  'fromTokenAmount' | 'toTokenAmount'
> = {
  [TokenAmountControlTypes.Pay]: 'fromTokenAmount',
  [TokenAmountControlTypes.Receive]: 'toTokenAmount',
}

export enum BondedTokenAmountControlTypes {
  token = 'token',
  bondedToken = 'bondedToken',
}

export const BONDED_TOKEN_AMOUNT_CONTROL_STYLED_FIELD_NAMES: Record<
  BondedTokenAmountControlTypes,
  'styledTokenAmount' | 'styledBondedTokenAmount'
> = {
  [BondedTokenAmountControlTypes.token]: 'styledTokenAmount',
  [BondedTokenAmountControlTypes.bondedToken]: 'styledBondedTokenAmount',
}

export const BONDED_TOKEN_AMOUNT_CONTROL_FIELD_NAMES: Record<
  BondedTokenAmountControlTypes,
  'tokenAmount' | 'bondedTokenAmount'
> = {
  [BondedTokenAmountControlTypes.token]: 'tokenAmount',
  [BondedTokenAmountControlTypes.bondedToken]: 'bondedTokenAmount',
}

export const TOAST_LABELS: Record<
  TransactionStatus | ErrorType | 'notification' | 'tokenNotification',
  string
> = {
  success: 'Success!',
  pending: 'Transaction pending',
  error: 'Transaction Error',
  apiError: 'Fetching error',
  warning: 'Warning',
  notification: 'Notification',
  tokenNotification: 'Token Notification',
}

export const DEFAULT_FROM_TOKEN = (
  DEFAULT_CHAIN_ID === hyperEvm.id
    ? {
        decimals: 6,
        symbol: 'USD₮0',
        name: 'USD₮0',
        isNative: false,
        tokenURI: '/hyper-logos/usdt0.svg',
        address: '0xB8CE59FC3717ada4C02eaDF9682A9e934F625ebb',
        tags: ['stablecoins'],
        onTwap: true,
      }
    : {
        decimals: 18,
        symbol: 'BERA',
        name: 'BERA Token',
        isNative: true,
        tokenURI: 'https://images.oogabooga.io/bera.png',
        address: zeroAddress,
        tags: ['bluechip'],
        onTwap: false,
      }
) satisfies Token

export const DEFAULT_DCA_FROM_TOKEN = {
  decimals: 18,
  symbol: 'WBERA',
  name: 'Wrapped Bera',
  isNative: false,
  tokenURI: 'https://images.oogabooga.io/wbera.png',
  address: '0x6969696969696969696969696969696969696969',
  tags: ['bluechip'],
  onTwap: true,
} satisfies Token

export const HONEY_TOKEN = {
  decimals: 18,
  symbol: 'HONEY',
  name: 'HONEY',
  isNative: false,
  address: '0xFCBD14DC51f0A4d49d5E53C2E0950e0bC26d0Dce',
  tokenURI: 'https://images.oogabooga.io/honey.png',
  tags: ['stablecoins'],
  onTwap: true,
} satisfies Token

export const DEFAULT_TO_TOKEN = (
  DEFAULT_CHAIN_ID === hyperEvm.id
    ? {
        decimals: 18,
        symbol: 'kHYPE',
        name: 'kHYPE',
        isNative: false,
        address: '0xfD739d4e423301CE9385c1fb8850539D657C296D',
        tokenURI: '/khype.png',
        tags: ['bluechip'],
        onTwap: false,
      }
    : {
        decimals: 18,
        symbol: 'OOGA',
        name: 'OOGA BOOGA',
        isNative: false,
        tokenURI: '/ooga-logo-actual.png',
        address: '0x009af46Df68DB0E76BFe9EA35663f6Ed17877956',
        tags: ['bluechip', 'featured'],
        onTwap: true,
      }
) as Token

export const SOCIAL_MEDIA_LINKS: Record<SocialMedia, string> = {
  twitter: 'https://twitter.com/0xoogabooga',
  discord: 'https://discord.com/invite/0xoogabooga',
  github: 'https://github.com/0xoogabooga',
}

export const DEFAULT_ERROR_MESSAGE = 'Server side issue'
export const TRANSACTION_ERROR_MESSAGE = 'Transaction failed'
export const USER_REJECTED_ERROR_MESSAGE = 'User rejected the transaction'

export const FOOTER_LINKS: FootLink[] = [
  { text: 'TERMS OF USE', subText: 'LEGAL TERMS', link: '/terms-of-use' },
  {
    text: 'DOCS',
    subText: 'LEARN MORE',
    link: 'https://docs.oogabooga.io/',
  },
  {
    text: 'SECURITY AUDIT',
    subText: 'ZELLIC REPORT',
    link: 'https://github.com/Zellic/publications/blob/master/Ooga%20Booga%20-%20Zellic%20Audit%20Report.pdf',
  },
]

export const PERMIT_VERSION = '1'

export const TRADE_INFO_TOOlTIPS = {
  PRICE_IMPACT:
    'Price impact refers to the difference between the market price and the price due to trade size.',
  SLIPPAGE_TOLERANCE:
    'Slippage tolerance is the percentage of price movement a trader is willing to endure from the executed price to the expected trade price.',
  MIN_AMOUNT_OUT:
    'Minimum amount out is the least amount of tokens you will receive from the swap.',
  GAS_FEES: `Gas fees are the costs required to successfully conduct a transaction or execute a contract on the ${DEFAULT_CHAIN_ID === berachain.id ? 'Berachain' : 'HyperEVM'} blockchain.`,
  FEES:
    DEFAULT_CHAIN_ID === berachain.id
      ? "On every transaction of which Ooga Booga beats BeraSwap and Kodiak's quote by at least 0.15%, a 0.069% transaction fee is taken."
      : "We don't charge fees right now!",
}

export const DEFAULT_BALANCE_DATA = {
  balance: undefined,
  usdBalance: undefined,
}

export const EPSILON = 1e-6
export const BERA_EPSILON = 0.001

export const BEX_LIQUIDITY_PROVIDER = 'Bex'
export const KODIAK_LIQUIDITY_PROVIDER = 'Kodiak'

export const LIQUIDITY_PROVIDERS_LOGO: Record<string, string> = {
  [BEX_LIQUIDITY_PROVIDER]: '/logos/bex-logo.svg',
  [KODIAK_LIQUIDITY_PROVIDER]: '/logos/kodiak-logo.svg',
}

export const SECOND_TO_TIME_UNIT = {
  [60]: 'minute',
  [60 * 60]: 'hour',
  [60 * 60 * 24]: 'day',
}

export const EXCLUDED_ERROR_MESSAGES = [
  'User rejected',
  'User denied',
  'User cancelled',
  'wallet must has at least one account',
]

export const MAX_LOADING_DURATION = 120000
export const MAX_SUCCESS_TOAST_DURATION = 120000
export const SUCCESS_TOAST_DURATION = 5000

export const MAX_UINT256_MINUS_ONE = BigInt(
  '115792089237316195423570985008687907853269984665640564039457584007913129639934',
)

export const BERANAMES_DOMAIN_END = '.\u{1F43B}\u{26D3}'
export const FEE_EXCEEDS_AMOUNT_MESSAGE = `Not enough ${DEFAULT_CHAIN_ID === berachain.id ? 'BERA' : 'HYPE'} to cover fees`

export const OLD_BERA_ADDRESS = '0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee'

export const TX_SPEED_TABS: TabItem[] = [
  { name: 'Low', value: 'slow' },
  { name: 'Mid', value: 'standard' },
  { name: 'High', value: 'fast' },
  { name: 'Instant', value: 'rapid' },
]

export const DEFAULT_SLIPPAGE = '0.5'

export enum Breakpoints {
  XS = 'xs',
  SM = 'sm',
  MD = 'md',
  LG = 'lg',
  XL = 'xl',
  XXL = '2xl',
}

export const BREAKPOINTS: { [key in Breakpoints]: number } = {
  [Breakpoints.XS]: 0,
  [Breakpoints.SM]: 640,
  [Breakpoints.MD]: 768,
  [Breakpoints.LG]: 1024,
  [Breakpoints.XL]: 1280,
  [Breakpoints.XXL]: 1536,
}

export const DEFAULT_HEADER_MESSAGE = 'Notification'

export type SortingType = 'asc' | 'desc'

export const HYPER_EVM_EXPLORER_LINK = 'https://hyperevmscan.io'

export const chainExplorers: Record<number, string | undefined> = {
  [hyperEvm.id]: HYPER_EVM_EXPLORER_LINK,
  [arbitrum.id]: arbitrum.blockExplorers.default.url,
  [arbitrumSepolia.id]: arbitrumSepolia.blockExplorers.default.url,
  [berachain.id]: berachain.blockExplorers.default.url,
}

export const BUY_OOGA_LINK =
  'https://relay.link/bridge/berachain?fromChainId=999&toCurrency=0x009af46df68db0e76bfe9ea35663f6ed17877956'
