import { berachainTestnetcArtio } from '@oogabooga/core'
import type { Address, Chain } from 'viem'
import { berachainTestnetbArtio } from 'viem/chains'

const VERCEL_ENV = process.env.NEXT_PUBLIC_VERCEL_ENV ?? 'development'
export const IS_DEV_ENV = VERCEL_ENV === 'development'

//todo rpc urls
export const berachainMainnet = {
  id: 80094 as 8094,
  name: 'Berachain Mainnet',
  nativeCurrency: { name: 'BERA', symbol: 'BERA', decimals: 18 },
  rpcUrls: {
    default: {
      http: [
        'https://ancient-newest-dawn.furtim-network.quiknode.pro/016ae318779164b2eed6eb72fbf7d07e23564d56',
        // 'https://rpc.berachain.com'
      ],
    },
    public: {
      http: [
        'https://ancient-newest-dawn.furtim-network.quiknode.pro/016ae318779164b2eed6eb72fbf7d07e23564d56',
        // 'https://rpc.berachain.com'
      ],
    },
  },
  blockExplorers: {
    default: { name: 'BeraTrail', url: 'https://80094.routescan.io/' },
  },
  contracts: {
    multicall3: {
      address: '0xcA11bde05977b3631167028862bE2a173976CA11',
      blockCreated: 0,
    },
  },
} satisfies Chain

export const DEFAULT_CHAIN_ID = berachainMainnet.id
export const DEFAULT_CHAIN = berachainMainnet

type ChainConfig = {
  OB_API_BASE_URL: string
  OOGA_TOKEN_ADDRESS: Address
  SOOGA_TOKEN_ADDRESS: Address
  OOGA_REWARDS_ADDRESS: Address
  CHAIN_NAME: string
  HONEY_ADDRESS: Address
}

export const SUPPORTED_DEV_CHAINS = [
  berachainMainnet.id,
  berachainTestnetbArtio.id,
  berachainTestnetcArtio.id,
] as const
export const SUPPORTED_PROD_CHAINS = [
  berachainMainnet.id,
  berachainTestnetbArtio.id,
] as const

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

export const getChainIdConfig = (chainId: SupportedChainIds) => {
  if (IS_DEV_ENV) {
    if (SUPPORTED_DEV_CHAINS.includes(chainId as any)) {
      // @ts-ignore
      return DEV_CHAIN_CONFIG[chainId]
    }
  } else {
    if (SUPPORTED_PROD_CHAINS.includes(chainId as any)) {
      // @ts-ignore
      return PROD_CHAIN_CONFIG[chainId]
    }
  }
}

export const WRAPPED_NATIVE_TOKEN_ADDRESS: Record<SupportDevChainIds, Address> =
  {
    [berachainTestnetbArtio.id]: '0x7507c1dc16935B82698e4C63f2746A2fCf994dF8',
    [berachainTestnetcArtio.id]: '0x6969696969696969696969696969696969696969',
    [berachainMainnet.id]: '0x6969696969696969696969696969696969696969',
  }

export const DEV_CHAIN_CONFIG: Record<SupportDevChainIds, ChainConfig> = {
  [berachainMainnet.id]: {
    OB_API_BASE_URL:
      'https://internal-gateway-mainnet-development-testnet.up.railway.app',
    OOGA_TOKEN_ADDRESS: '0x',
    SOOGA_TOKEN_ADDRESS: '0x',
    OOGA_REWARDS_ADDRESS: '0x',
    CHAIN_NAME: 'Berachain',
    HONEY_ADDRESS: '0xFCBD14DC51f0A4d49d5E53C2E0950e0bC26d0Dce',
  },
  [berachainTestnetbArtio.id]: {
    OB_API_BASE_URL: 'https://internal-oogabooga.up.railway.app',
    OOGA_TOKEN_ADDRESS: '0x64BF836dB68476dFD3D6Cb086a9A674E8D25009a',
    SOOGA_TOKEN_ADDRESS: '0x9D80709C9BE9E003Dc082F81A2542Ca7f619CA7B',
    OOGA_REWARDS_ADDRESS: '0x83D676CdE6C1B9E3004b8984e223567A321E82c0',
    CHAIN_NAME: 'bArtio',
    HONEY_ADDRESS: '0x0E4aaF1351de4c0264C5c7056Ef3777b41BD8e03',
  },
  [berachainTestnetcArtio.id]: {
    OB_API_BASE_URL: 'https://internal-gateway-cartio-dev.up.railway.app',
    OOGA_TOKEN_ADDRESS: '0x55812Bd8683EC95374E42ECfbbc5fb965B3D009a',
    SOOGA_TOKEN_ADDRESS: '0x5f1A9bfC9D249e60F244cDDde0B3FDd2d1575990',
    OOGA_REWARDS_ADDRESS: '0x501aE839eA58D3B58761E017f87358117b7894D9',
    CHAIN_NAME: 'cArtio',
    HONEY_ADDRESS: '0xd137593CDB341CcC78426c54Fb98435C60Da193c',
  },
}

export const PROD_CHAIN_CONFIG: Record<SupportProdChainIds, ChainConfig> = {
  [berachainTestnetbArtio.id]: {
    OB_API_BASE_URL: 'https://bartio.internal.oogabooga.io',
    OOGA_TOKEN_ADDRESS: '0x55812Bd8683EC95374E42ECfbbc5fb965B3D009a',
    SOOGA_TOKEN_ADDRESS: '0xf1614E3DFf809CAA5360a1B0609A7BAf39943445',
    OOGA_REWARDS_ADDRESS: '0x1F58d9B7abe665488191A0b4fe963d34A8d76956',
    CHAIN_NAME: 'bArtio',
    HONEY_ADDRESS: '0x0E4aaF1351de4c0264C5c7056Ef3777b41BD8e03',
  },
  [berachainMainnet.id]: {
    OB_API_BASE_URL: 'https://mainnet.internal.oogabooga.io',
    OOGA_TOKEN_ADDRESS: '0x',
    SOOGA_TOKEN_ADDRESS: '0x',
    OOGA_REWARDS_ADDRESS: '0x',
    CHAIN_NAME: 'Berachain',
    HONEY_ADDRESS: '0xFCBD14DC51f0A4d49d5E53C2E0950e0bC26d0Dce',
  },
}

type ConfigType = {
  POSTHOG_HOST: string
  LP_URL: string
  IS_GASLESS_TX_ENABLED: boolean
  IS_CUSTOM_TOKENS_AVAILABLE: boolean
  OB_URL: string
  UNSTAKE_VESTING_BASE_UNIT: number
  OOGA_BUCK: Address
  OOGA_BUCK_CONVERTER: Address
  ARB_USDC_ADDRESS: Address
  OOGA_BUCKS_DISTRIBUTOR: Address
  OOGA_BUCKS_API: string
  IS_OOGA_BUCKS_ENABLED: boolean
  IS_PRIORITY_TRANSACTIONS: boolean
  CHAIN_CONFIG:
    | Record<SupportDevChainIds, ChainConfig>
    | Record<SupportProdChainIds, ChainConfig>
  IS_CONCURRENT_TRANSACTIONS: boolean
  TRADING_LEDGER_CONTRACT: Address
  TRADING_COMPETITION_API_URL: string
  IS_TRADING_COMPETITION_ENABLED?: boolean
}

const DEVELOPMENT_CONFIG: ConfigType = {
  POSTHOG_HOST: 'https://us.i.posthog.com',
  LP_URL: 'https://ooga-booga-dapp-lp.vercel.app/',
  IS_GASLESS_TX_ENABLED: false,
  IS_CUSTOM_TOKENS_AVAILABLE: true,
  OB_URL: 'https://oogabooga-dapp.vercel.app/',
  UNSTAKE_VESTING_BASE_UNIT: 60 * 60 * 24, // number of seconds in a day - contract intervals are set to days
  OOGA_BUCK: '0x4cb3aec8c8027f7c5129108b261782185c0a1ce7',
  OOGA_BUCK_CONVERTER: '0x66f6bf27119e73a9ca92ae039b6b9b3c1fe58c25',
  ARB_USDC_ADDRESS: '0x7e470dfaa130ba6597c63f2bf3d880c7364bfc3a',
  OOGA_BUCKS_DISTRIBUTOR: '0x6a9f2bb576f58155908e73b459509b3c0d93fff2',
  OOGA_BUCKS_API: 'https://oogabucks-development-testnet.up.railway.app',
  IS_OOGA_BUCKS_ENABLED: true,
  IS_PRIORITY_TRANSACTIONS: true,
  CHAIN_CONFIG: DEV_CHAIN_CONFIG,
  IS_CONCURRENT_TRANSACTIONS: true,
  TRADING_LEDGER_CONTRACT: '0xe7aBe081Ed729746309810c8E8FB568Ce80bD675',
  TRADING_COMPETITION_API_URL:
    'https://trading-competition-development-testnet.up.railway.app',
  IS_TRADING_COMPETITION_ENABLED: true,
}

const PRODUCTION_CONFIG: ConfigType = {
  POSTHOG_HOST: 'https://us.i.posthog.com',
  LP_URL: 'https://oogabooga.io',
  IS_GASLESS_TX_ENABLED: false,
  IS_CUSTOM_TOKENS_AVAILABLE: true,
  OB_URL: 'https://app.oogabooga.io/',
  UNSTAKE_VESTING_BASE_UNIT: 60 * 60 * 24, // number of seconds in a day - contract intervals are set to days
  OOGA_BUCK: '0xbbe52eb5e079cd2e9b31ffd21d677cf24f7cb925',
  OOGA_BUCK_CONVERTER: '0x93412Da46AbfC6C09D87870DFab81Cb993372304',
  ARB_USDC_ADDRESS: '0xaf88d065e77c8cC2239327C5EDb3A432268e5831',
  OOGA_BUCKS_DISTRIBUTOR: '0xb4911232b9594fceda7f01a0dbc6ffb3d252f6c4',
  OOGA_BUCKS_API: 'https://oogabuck.oogabooga.io',
  IS_OOGA_BUCKS_ENABLED: true,
  IS_PRIORITY_TRANSACTIONS: true,
  CHAIN_CONFIG: PROD_CHAIN_CONFIG,
  IS_CONCURRENT_TRANSACTIONS: true,
  TRADING_LEDGER_CONTRACT: '0xB2C89ea4020c239CbF0A4fFe39b900d36910E481',
  TRADING_COMPETITION_API_URL: 'https://competition.oogabooga.io',
  IS_TRADING_COMPETITION_ENABLED: true,
}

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
