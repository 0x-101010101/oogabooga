import type { Token } from '@/api/ob-api/types'
import type { TabItem } from '@/components/swap-settings/tabs/settings-tabs'
import {
  type ErrorType,
  type FootLink,
  type SocialMedia,
  TokenAmountControlTypes,
  type TransactionStatus,
} from '@/lib/types'
import { GAS_FEE_TIERS } from '@oogabooga/gas-estimator/src/config'
import { zeroAddress } from 'viem'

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

export enum StakedTokenAmountControlTypes {
  token = 'token',
  stakedToken = 'stakedToken',
}

export const STAKED_TOKEN_AMOUNT_CONTROL_STYLED_FIELD_NAMES: Record<
  StakedTokenAmountControlTypes,
  'styledTokenAmount' | 'styledStakedTokenAmount'
> = {
  [StakedTokenAmountControlTypes.token]: 'styledTokenAmount',
  [StakedTokenAmountControlTypes.stakedToken]: 'styledStakedTokenAmount',
}

export const STAKED_TOKEN_AMOUNT_CONTROL_FIELD_NAMES: Record<
  StakedTokenAmountControlTypes,
  'tokenAmount' | 'stakedTokenAmount'
> = {
  [StakedTokenAmountControlTypes.token]: 'tokenAmount',
  [StakedTokenAmountControlTypes.stakedToken]: 'stakedTokenAmount',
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

export const DEFAULT_FROM_TOKEN = {
  decimals: 18,
  symbol: 'BERA',
  name: 'BERA Token',
  isNative: true,
  tokenURI:
    'https://artio-static-asset-public.s3.ap-southeast-1.amazonaws.com/assets/bera.png',
  address: zeroAddress,
  tags: ['bluechip'],
} satisfies Token

export const DEFAULT_TO_TOKEN = {
  decimals: 18,
  symbol: 'HONEY',
  name: 'HONEY',
  isNative: false,
  // address: '0x0E4aaF1351de4c0264C5c7056Ef3777b41BD8e03', // bartio
  address: '0xFCBD14DC51f0A4d49d5E53C2E0950e0bC26d0Dce',
  tokenURI:
    'https://artio-static-asset-public.s3.ap-southeast-1.amazonaws.com/assets/honey.png',
  tags: ['stablecoins'],
} satisfies Token

export const SOCIAL_MEDIA_LINKS: Record<SocialMedia, string> = {
  twitter: 'https://twitter.com/0xoogabooga',
  discord: 'https://discord.com/invite/0xoogabooga',
  github: 'https://github.com/0xoogabooga',
}

export const DEFAULT_ERROR_MESSAGE = 'Server side issue'
export const TRANSACTION_ERROR_MESSAGE = 'Transaction failed'
export const USER_REJECTED_ERROR_MESSAGE = 'User rejected the transaction'

export const BERA_CHAIN_EXPLORER = 'https://bartio.beratrail.io'

export const FOOTER_LINKS: FootLink[] = [
  { text: 'TERMS OF USE', subText: 'LEGAL TERMS', link: '/terms-of-use' },
  {
    text: 'DOCS',
    subText: 'LEARN MORE',
    link: 'https://docs.oogabooga.io/',
  },
  {
    text: 'SECURITY AUDIT',
    subText: 'ZELIC REPORT',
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
  GAS_FEES:
    'Gas fees are the costs required to successfully conduct a transaction or execute a contract on the Berachain blockchain.',
  FEES: "On every transaction of which Ooga Booga beats BeraSwap and Kodiak's quote by at least 0.15%, a 0.069% transaction fee is taken.",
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
export const FEE_EXCEEDS_AMOUNT_MESSAGE = 'Not enough BERA to cover fees'

export const OLD_BERA_ADDRESS = '0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee'

export const DEFAULT_SIMULATION_ADDRESS =
  '0x590e3fa454Ae07A3cA7aC37383dcd459Dd0B20D8'

export const TX_SPEED_TABS: TabItem[] = [
  { name: 'Low', value: GAS_FEE_TIERS.slow },
  { name: 'Mid', value: GAS_FEE_TIERS.standard },
  { name: 'High', value: GAS_FEE_TIERS.fast },
  { name: 'Instant', value: GAS_FEE_TIERS.rapid },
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
