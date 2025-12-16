import type { Address } from 'viem'
import { berachain } from 'viem/chains'

type ConfigType = {
  POSTHOG_HOST: string
  OB_API_BASE_URL: string
  PUBLIC_API_BASE_URL: string
  LP_URL: string
  IS_GASLESS_TX_ENABLED: boolean
  IS_CUSTOM_TOKENS_AVAILABLE: boolean
  OB_URL: string
  OOGA_TOKEN_ADDRESS: Address
  BOOGA_TOKEN_ADDRESS: Address
  OOGA_REWARDS_ADDRESS: Address
  UNSTAKE_VESTING_BASE_UNIT: number
}

export const DEFAULT_CHAIN_ID = berachain.id

const VERCEL_ENV = process.env.NEXT_PUBLIC_VERCEL_ENV ?? 'development'

const IS_DEV_ENV = VERCEL_ENV === 'development'

const DEVELOPMENT_CONFIG: ConfigType = {
  POSTHOG_HOST: 'https://us.i.posthog.com',
  OB_API_BASE_URL:
    'https://internal-gateway-mainnet-dev-development-testnet.up.railway.app',
  PUBLIC_API_BASE_URL:
    'https://internal-gateway-mainnet-dev.up.railway.app/swap',
  LP_URL: 'https://ooga-booga-dapp-lp.vercel.app/',
  IS_GASLESS_TX_ENABLED: false,
  IS_CUSTOM_TOKENS_AVAILABLE: false,
  OB_URL: 'https://oogabooga-dapp.vercel.app/',
  OOGA_TOKEN_ADDRESS: '0x64BF836dB68476dFD3D6Cb086a9A674E8D25009a',
  BOOGA_TOKEN_ADDRESS: '0x9D80709C9BE9E003Dc082F81A2542Ca7f619CA7B',
  OOGA_REWARDS_ADDRESS: '0x83D676CdE6C1B9E3004b8984e223567A321E82c0',
  // UNSTAKE_VESTING_BASE_UNIT: 60, // number of seconds in an hour - contract intervals are set to hours
  UNSTAKE_VESTING_BASE_UNIT: 60 * 60 * 24, // number of seconds in a day - contract intervals are set to days
}

const PRODUCTION_CONFIG: ConfigType = {
  POSTHOG_HOST: 'https://us.i.posthog.com',
  OB_API_BASE_URL: 'https://mainnet.internal.oogabooga.io',
  PUBLIC_API_BASE_URL: 'https://mainnet.internal.oogabooga.io/swap',
  LP_URL: 'https://oogabooga.io',
  IS_GASLESS_TX_ENABLED: false,
  IS_CUSTOM_TOKENS_AVAILABLE: false,
  OB_URL: 'https://app.oogabooga.io/',
  OOGA_TOKEN_ADDRESS: '0x55812Bd8683EC95374E42ECfbbc5fb965B3D009a',
  BOOGA_TOKEN_ADDRESS: '0xf1614E3DFf809CAA5360a1B0609A7BAf39943445',
  OOGA_REWARDS_ADDRESS: '0x1F58d9B7abe665488191A0b4fe963d34A8d76956',
  UNSTAKE_VESTING_BASE_UNIT: 60 * 60 * 24, // number of seconds in a day - contract intervals are set to days
}

export const CONFIG = IS_DEV_ENV ? DEVELOPMENT_CONFIG : PRODUCTION_CONFIG

export const GOOGLE_ANALYTICS = process.env
  .NEXT_PUBLIC_GOOGLE_ANALYTICS as string
export const POSTHOG_KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY as string

if (!GOOGLE_ANALYTICS) {
  throw new Error('Missing NEXT_PUBLIC_GOOGLE_ANALYTICS')
}

if (!POSTHOG_KEY) {
  throw new Error('Missing NEXT_PUBLIC_POSTHOG_KEY')
}
