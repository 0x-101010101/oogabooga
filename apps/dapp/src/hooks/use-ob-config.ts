import type { Address } from 'viem'
import { berachain } from 'viem/chains'
import { useAccount } from 'wagmi'
import type { Token } from '@/api/ob-api/types'
import { NavigationLabels } from '@/components/header/navigation/constant'
import {
  CONFIG,
  DEFAULT_CHAIN_ID,
  getChainIdConfig,
  IS_DEV_ENV,
  isSupportedChainId,
  SUPPORTED_DEV_CHAINS,
  SUPPORTED_PROD_CHAINS,
  type SupportedChainIds,
} from '@/config/env'
import { BUY_OOGA_LINK } from '@/lib/constants/constants'

interface UseObConfigReturnType {
  OOGA_TOKEN_DETAILS: Token
  BONDED_OOGA_TOKEN_DETAILS: Token
  chainId: SupportedChainIds | undefined
  isChainSelector: boolean
  isConnected: boolean
  allowedChainIDs: number[]
  HEADER_NAVIGATION_LINKS: {
    label: NavigationLabels
    address: string
    imgSrc?: string
    disabled?: boolean
    dropDownContent?: {
      label: string
      url: string
    }[]
  }[]
  // Include other properties from account and currentChainConfig if needed
  [key: string]: any
}

export const useObConfig = (): UseObConfigReturnType => {
  const account = useAccount()

  const currentChainConfig = getChainIdConfig(
    account.chainId as SupportedChainIds,
  )

  const OOGA_TOKEN_DETAILS = {
    decimals: 18,
    symbol: 'OOGA',
    name: 'OOGA BOOGA',
    isNative: false,
    tokenURI: '/ooga-logo-actual.png',
    address: currentChainConfig
      ? currentChainConfig.OOGA_TOKEN_ADDRESS
      : //@ts-ignore
        CONFIG.CHAIN_CONFIG[DEFAULT_CHAIN_ID].OOGA_TOKEN_ADDRESS,
    tags: ['bluechip'],
  } as Token

  const BONDED_OOGA_TOKEN_DETAILS = {
    decimals: 18,
    symbol: 'bOOGA',
    name: 'bonded OOGA BOOGA',
    isNative: false,
    tokenURI: '/booga-og-logo.png',
    address: currentChainConfig
      ? currentChainConfig.BOOGA_TOKEN_ADDRESS
      : //@ts-ignore
        CONFIG.CHAIN_CONFIG[DEFAULT_CHAIN_ID].BOOGA_TOKEN_ADDRESS,
    tags: ['bluechip'],
  } as Token

  const OOGA_REWARDS_ADDRESS =
    CONFIG.CHAIN_CONFIG[DEFAULT_CHAIN_ID].OOGA_REWARDS_ADDRESS

  const HONEY_ADDRESS = CONFIG.CHAIN_CONFIG[DEFAULT_CHAIN_ID].HONEY_ADDRESS

  const OOGA_AIRDROP_CONTRACT_ADDRESS =
    '0x32d13f7bc4DEe84b86AEd6B556e866c462f66273' as Address

  const X_OOGA_TOKEN_ADDRESS =
    '0xA51BBCD74Dc35b31D2EDD2a109A9919019C355a6' as Address

  const X_OOGA_REDEEMER_ADDRESS =
    '0x6e27F332569072c40A2a0644c3Ecf53A58d0a4c6' as Address

  const isChainSelector = Object.keys(CONFIG.CHAIN_CONFIG).length > 1

  const isConnected = !!(account.chainId && account.address)

  const allowedChainIDs = IS_DEV_ENV
    ? [...SUPPORTED_DEV_CHAINS]
    : [...SUPPORTED_PROD_CHAINS]

  const chainId = isSupportedChainId(account.chainId)
    ? account.chainId
    : undefined

  const chainIdKey = chainId ?? DEFAULT_CHAIN_ID

  const isBerachain = DEFAULT_CHAIN_ID === berachain.id

  const HEADER_NAVIGATION_LINKS: {
    label: NavigationLabels
    address: string
    imgSrc?: string
    disabled?: boolean
    dropDownContent?: { label: string; url: string }[]
  }[] = isBerachain
    ? [
        { label: NavigationLabels.Trade, address: '/' },
        { label: NavigationLabels.Bond, address: '/bond' },
        { label: NavigationLabels.Explorer, address: '/explorer' },
        { label: NavigationLabels.Analytics, address: '/analytics' },
        { label: NavigationLabels.TWAP, address: '/twap' },
      ]
    : [
        { label: NavigationLabels.Trade, address: '/' },
        // { label: NavigationLabels.Bond, address: '/bond' },
        { label: NavigationLabels.Explorer, address: '/explorer' },
        { label: NavigationLabels.Analytics, address: '/analytics' },
        // { label: NavigationLabels.TWAP, address: '/twap' },
        {
          label: NavigationLabels.META_AGGREGATOR,
          address: '/meta-aggregator',
          disabled: !IS_DEV_ENV,
        },
        {
          label: NavigationLabels.BuyOOGA,
          address: BUY_OOGA_LINK,
        },
      ]

  return {
    ...account,
    ...currentChainConfig,
    OOGA_TOKEN_DETAILS,
    BONDED_OOGA_TOKEN_DETAILS,
    chainId,
    // chainIdKey is used for query keys that must not be undefined, even if the wallet is not connected or during the initial mount.
    chainIdKey,
    isChainSelector,
    isConnected,
    allowedChainIDs,
    HEADER_NAVIGATION_LINKS,
    OOGA_REWARDS_ADDRESS,
    OOGA_AIRDROP_CONTRACT_ADDRESS,
    X_OOGA_REDEEMER_ADDRESS,
    X_OOGA_TOKEN_ADDRESS,
    HONEY_ADDRESS,
  }
}
