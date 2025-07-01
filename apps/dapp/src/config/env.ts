import type { Rpc } from '@/lib/types'
import { getChain, hyperEvm } from '@oogabooga/core'
import type { TokenListSupportedChain } from '@oogabooga/tokens'
import type { Address } from 'viem'
import { berachain, berachainBepolia } from 'viem/chains'

if (!process.env.NEXT_PUBLIC_APP_CHAIN_ID) {
  throw new Error('Missing NEXT_PUBLIC_APP_CHAIN_ID')
}

export const DEFAULT_CHAIN_ID = Number(
  process.env.NEXT_PUBLIC_APP_CHAIN_ID,
) as TokenListSupportedChain

const VERCEL_ENV = process.env.NEXT_PUBLIC_VERCEL_ENV ?? 'development'
export const IS_DEV_ENV = VERCEL_ENV === 'development'
export const IS_STAKING_AVAILABLE =
  process.env.NEXT_PUBLIC_IS_STAKING_AVAILABLE === 'true'

export const DEFAULT_CHAIN = getChain(DEFAULT_CHAIN_ID)

type ChainConfig = {
  OB_API_BASE_URL: string
  OOGA_TOKEN_ADDRESS: Address
  BOOGA_TOKEN_ADDRESS: Address
  OOGA_REWARDS_ADDRESS: Address
  CHAIN_NAME: string
  HONEY_ADDRESS: Address
  SPECIAL_TOKENS: Address[]
}

export const SUPPORTED_DEV_CHAINS = [DEFAULT_CHAIN_ID] as const
export const SUPPORTED_PROD_CHAINS = [DEFAULT_CHAIN_ID] as const

export const isSupportedChainId = (
  chainId: number | undefined,
): chainId is SupportedChainIds => {
  return (
    SUPPORTED_DEV_CHAINS.includes(chainId as any) ||
    SUPPORTED_PROD_CHAINS.includes(chainId as any)
  )
}

export type SupportDevChainIds = (typeof SUPPORTED_DEV_CHAINS)[number]
export type SupportProdChainIds = (typeof SUPPORTED_PROD_CHAINS)[number]
export type SupportedChainIds = SupportDevChainIds | SupportProdChainIds

export const getChainIdConfig = (chainId: SupportedChainIds): ChainConfig => {
  if (IS_DEV_ENV) {
    if (SUPPORTED_DEV_CHAINS.includes(chainId as SupportDevChainIds)) {
      return DEV_CHAIN_CONFIG[chainId]
    }
    return DEV_CHAIN_CONFIG[DEFAULT_CHAIN_ID]
  } else {
    if (SUPPORTED_PROD_CHAINS.includes(chainId as SupportProdChainIds)) {
      return PROD_CHAIN_CONFIG[chainId as SupportProdChainIds]
    }
    return DEV_CHAIN_CONFIG[DEFAULT_CHAIN_ID]
  }
}

export const WRAPPED_NATIVE_TOKEN_ADDRESS: Record<SupportDevChainIds, Address> =
  {
    [berachain.id]: '0x6969696969696969696969696969696969696969',
    [hyperEvm.id]: '0x5555555555555555555555555555555555555555',
    [berachainBepolia.id]: '0x6969696969696969696969696969696969696969',
  }

export const RPC_LIST: Record<SupportDevChainIds, Rpc[]> = {
  [berachain.id]: [
    { name: 'Berachain', url: 'https://rpc.berachain.com' },
    { name: 'DRPC', url: 'https://berachain.drpc.org' },
    { name: 'Blockpi', url: 'https://berachain.blockpi.network/v1/rpc/public' },
  ],
  [hyperEvm.id]: [
    { name: 'HyperEVM', url: 'https://rpc.hyperliquid.xyz/evm' },
    { name: 'hlfinance', url: 'https://rpc.hyperlend.finance' },
    { name: 'DRPC', url: 'https://hyperliquid.drpc.org' },
  ],
  [berachainBepolia.id]: [
    { name: 'Berachain Bepolia', url: 'https://bepolia.berachain.com' }, //todo to fill it right
  ],
}

export const DEV_CHAIN_CONFIG: Record<SupportDevChainIds, ChainConfig> = {
  [berachain.id]: {
    OB_API_BASE_URL:
      'https://internal-gateway-mainnet-dev-development-testnet.up.railway.app',
    OOGA_TOKEN_ADDRESS: '0x009af46Df68DB0E76BFe9EA35663f6Ed17877956',
    BOOGA_TOKEN_ADDRESS: '0xFa663E26B34EC3A45f5e1d3484CFBF3cF10f42af',
    OOGA_REWARDS_ADDRESS: '0x74289002d52e767b7528b82450ba56dc6aa37fcd',
    CHAIN_NAME: 'Berachain',
    HONEY_ADDRESS: '0xFCBD14DC51f0A4d49d5E53C2E0950e0bC26d0Dce',
    SPECIAL_TOKENS: [
      '0xC52957669c712a0B6e1a04Da541e76c573130697', // berachain
      '0x231A6BD8eB88Cfa42776B7Ac575CeCAf82bf1E21', // beraplug
      '0x804CF700De1e18f2411Bd05aad5fa10d60e1900f', // aSUGAR
    ],
  },
  [berachainBepolia.id]: {
    OB_API_BASE_URL:
      'https://internal-gateway-mainnet-dev-development-testnet.up.railway.app',
    OOGA_TOKEN_ADDRESS: '0x009af46Df68DB0E76BFe9EA35663f6Ed17877956',
    BOOGA_TOKEN_ADDRESS: '0xFa663E26B34EC3A45f5e1d3484CFBF3cF10f42af',
    OOGA_REWARDS_ADDRESS: '0x74289002d52e767b7528b82450ba56dc6aa37fcd',
    CHAIN_NAME: 'Berachain',
    HONEY_ADDRESS: '0xFCBD14DC51f0A4d49d5E53C2E0950e0bC26d0Dce',
    SPECIAL_TOKENS: [
      '0xC52957669c712a0B6e1a04Da541e76c573130697', // berachain
      '0x231A6BD8eB88Cfa42776B7Ac575CeCAf82bf1E21', // beraplug
      '0x804CF700De1e18f2411Bd05aad5fa10d60e1900f', // aSUGAR
    ],
  },
  [hyperEvm.id]: {
    OB_API_BASE_URL: 'https://internal-gateway-hyperevm-dev.up.railway.app',
    OOGA_TOKEN_ADDRESS: '0x',
    BOOGA_TOKEN_ADDRESS: '0x',
    OOGA_REWARDS_ADDRESS: '0x',
    CHAIN_NAME: 'HyperEVM',
    HONEY_ADDRESS: '0xFCBD14DC51f0A4d49d5E53C2E0950e0bC26d0Dce',
    SPECIAL_TOKENS: [],
  },
}

export const PROD_CHAIN_CONFIG: Record<SupportProdChainIds, ChainConfig> = {
  [berachain.id]: {
    OB_API_BASE_URL: 'https://mainnet.internal.oogabooga.io',
    OOGA_TOKEN_ADDRESS: '0x009af46Df68DB0E76BFe9EA35663f6Ed17877956',
    BOOGA_TOKEN_ADDRESS: '0xFa663E26B34EC3A45f5e1d3484CFBF3cF10f42af',
    OOGA_REWARDS_ADDRESS: '0x74289002d52e767b7528b82450ba56dc6aa37fcd',
    CHAIN_NAME: 'Berachain',
    HONEY_ADDRESS: '0xFCBD14DC51f0A4d49d5E53C2E0950e0bC26d0Dce',
    SPECIAL_TOKENS: [
      '0xC52957669c712a0B6e1a04Da541e76c573130697', // berachain
      '0x231A6BD8eB88Cfa42776B7Ac575CeCAf82bf1E21', // beraplug
      '0x804CF700De1e18f2411Bd05aad5fa10d60e1900f', // aSUGAR
    ],
  },
  [berachainBepolia.id]: {
    OB_API_BASE_URL: 'https://mainnet.internal.oogabooga.io',
    OOGA_TOKEN_ADDRESS: '0x009af46Df68DB0E76BFe9EA35663f6Ed17877956',
    BOOGA_TOKEN_ADDRESS: '0xFa663E26B34EC3A45f5e1d3484CFBF3cF10f42af',
    OOGA_REWARDS_ADDRESS: '0x74289002d52e767b7528b82450ba56dc6aa37fcd',
    CHAIN_NAME: 'Berachain',
    HONEY_ADDRESS: '0xFCBD14DC51f0A4d49d5E53C2E0950e0bC26d0Dce',
    SPECIAL_TOKENS: [
      '0xC52957669c712a0B6e1a04Da541e76c573130697', // berachain
      '0x231A6BD8eB88Cfa42776B7Ac575CeCAf82bf1E21', // beraplug
      '0x804CF700De1e18f2411Bd05aad5fa10d60e1900f', // aSUGAR
    ],
  },
  [hyperEvm.id]: {
    OB_API_BASE_URL: 'https://internal-gateway-hyperevm-dev.up.railway.app',
    OOGA_TOKEN_ADDRESS: '0x',
    BOOGA_TOKEN_ADDRESS: '0x',
    OOGA_REWARDS_ADDRESS: '0x',
    CHAIN_NAME: 'HyperEVM',
    HONEY_ADDRESS: '0xFCBD14DC51f0A4d49d5E53C2E0950e0bC26d0Dce',
    SPECIAL_TOKENS: [],
  },
}

type ConfigType = {
  POSTHOG_HOST: string
  LP_URL: string
  IS_GASLESS_TX_ENABLED: boolean
  IS_CUSTOM_TOKENS_AVAILABLE: boolean
  OB_URL: string
  UNBOND_VESTING_BASE_UNIT: number
  IS_PRIORITY_TRANSACTIONS: boolean
  CHAIN_CONFIG:
    | Record<SupportDevChainIds, ChainConfig>
    | Record<SupportProdChainIds, ChainConfig>
  IS_CONCURRENT_TRANSACTIONS: boolean
  TRADING_LEDGER_CONTRACT: Address
}

const DEVELOPMENT_CONFIG: ConfigType = {
  POSTHOG_HOST: 'https://us.i.posthog.com',
  LP_URL: 'https://ooga-booga-dapp-lp.vercel.app/',
  IS_GASLESS_TX_ENABLED: false,
  IS_CUSTOM_TOKENS_AVAILABLE: true,
  OB_URL: 'https://oogabooga-dapp.vercel.app/',
  UNBOND_VESTING_BASE_UNIT: 60 * 60 * 24, // number of seconds in a day - contract intervals are set to days
  IS_PRIORITY_TRANSACTIONS: true,
  CHAIN_CONFIG: DEV_CHAIN_CONFIG,
  IS_CONCURRENT_TRANSACTIONS: true,
  TRADING_LEDGER_CONTRACT: '0xe7aBe081Ed729746309810c8E8FB568Ce80bD675',
}

const PRODUCTION_CONFIG: ConfigType = {
  POSTHOG_HOST: 'https://us.i.posthog.com',
  LP_URL: 'https://oogabooga.io',
  IS_GASLESS_TX_ENABLED: false,
  IS_CUSTOM_TOKENS_AVAILABLE: true,
  OB_URL: 'https://app.oogabooga.io/',
  UNBOND_VESTING_BASE_UNIT: 60 * 60 * 24, // number of seconds in a day - contract intervals are set to days
  IS_PRIORITY_TRANSACTIONS: true,
  CHAIN_CONFIG: PROD_CHAIN_CONFIG,
  IS_CONCURRENT_TRANSACTIONS: true,
  TRADING_LEDGER_CONTRACT: '0xB2C89ea4020c239CbF0A4fFe39b900d36910E481',
}

export const TRADE_DATA_POLLING_INTERVAL = 6000

export const CONFIG = IS_DEV_ENV ? DEVELOPMENT_CONFIG : PRODUCTION_CONFIG

export const GOOGLE_ANALYTICS = process.env
  .NEXT_PUBLIC_GOOGLE_ANALYTICS as string
export const WALLET_CONNECT_PROJECT_ID = process.env
  .NEXT_PUBLIC_WALLET_CONNECT_PROJECT_ID as string
export const POSTHOG_KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY as string

if (!GOOGLE_ANALYTICS) {
  throw new Error('Missing NEXT_PUBLIC_GOOGLE_ANALYTICS')
}

if (!WALLET_CONNECT_PROJECT_ID) {
  throw new Error('Missing WALLET_CONNECT_PROJECT_ID')
}

if (!POSTHOG_KEY) {
  throw new Error('Missing NEXT_PUBLIC_POSTHOG_KEY')
}
