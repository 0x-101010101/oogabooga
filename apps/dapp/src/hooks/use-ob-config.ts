import type { Token } from '@/api/ob-api/types'
import { NavigationLabels } from '@/components/header/navigation/constant'
import {
  CONFIG,
  DEFAULT_CHAIN_ID,
  IS_DEV_ENV,
  SUPPORTED_DEV_CHAINS,
  SUPPORTED_PROD_CHAINS,
  type SupportedChainIds,
  getChainIdConfig,
  isSupportedChainId,
} from '@/config/env'
import { isBerachainMainnet } from '@/lib/utils'
import { usePathname } from 'next/navigation'
import { arbitrum, arbitrumSepolia } from 'viem/chains'
import { useAccount } from 'wagmi'

interface UseObConfigReturnType {
  OOGA_TOKEN_DETAILS: Token
  STAKED_OOGA_TOKEN_DETAILS: Token
  chainId: SupportedChainIds | undefined
  isChainSelector: boolean
  isConnected: boolean
  allowedChainIDs: number[]
  HEADER_NAVIGATION_LINKS: {
    label: NavigationLabels
    address: string
    imgSrc?: string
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
    tokenURI: '/ooga-logo.png',
    address: currentChainConfig
      ? currentChainConfig.OOGA_TOKEN_ADDRESS
      : //@ts-ignore
        CONFIG.CHAIN_CONFIG[DEFAULT_CHAIN_ID].OOGA_TOKEN_ADDRESS,
    tags: ['bluechip'],
  } as Token

  const STAKED_OOGA_TOKEN_DETAILS = {
    decimals: 18,
    symbol: 'sOOGA',
    name: 'staked OOGA BOOGA',
    isNative: false,
    tokenURI: '/sooga-logo.png',
    address: currentChainConfig
      ? currentChainConfig.SOOGA_TOKEN_ADDRESS
      : //@ts-ignore
        CONFIG.CHAIN_CONFIG[DEFAULT_CHAIN_ID].SOOGA_TOKEN_ADDRESS,
    tags: ['bluechip'],
  } as Token

  const isChainSelector = Object.keys(CONFIG.CHAIN_CONFIG).length > 1

  const isConnected = !!(account.chainId && account.address)

  const pathname = usePathname()
  const allowedChainIDs = pathname.includes('oogabucks')
    ? IS_DEV_ENV
      ? [arbitrumSepolia.id]
      : [arbitrum.id]
    : IS_DEV_ENV
      ? [...SUPPORTED_DEV_CHAINS]
      : [...SUPPORTED_PROD_CHAINS]

  const chainId = isSupportedChainId(account.chainId)
    ? account.chainId
    : undefined

  const isMainnet = isBerachainMainnet(chainId)

  const HEADER_NAVIGATION_LINKS: {
    label: NavigationLabels
    address: string
    imgSrc?: string
  }[] = isMainnet
    ? [
        { label: NavigationLabels.Trade, address: '/' },
        { label: NavigationLabels.Explorer, address: '/explorer' },
        { label: NavigationLabels.Analytics, address: '/analytics' },
      ]
    : [
        { label: NavigationLabels.Trade, address: '/' },
        { label: NavigationLabels.Stake, address: '/stake' },
        { label: NavigationLabels.Explorer, address: '/explorer' },
        { label: NavigationLabels.Analytics, address: '/analytics' },
        {
          label: NavigationLabels.OogaBucks,
          address: '/oogabucks',
          imgSrc: '/token-logos/oogabucks.png',
        },
        {
          label: NavigationLabels.TradeAThon,
          address: '/competition',
          imgSrc: '/icons/competition/competition-logo.svg',
        },
      ]

  return {
    ...account,
    ...currentChainConfig,
    OOGA_TOKEN_DETAILS,
    STAKED_OOGA_TOKEN_DETAILS,
    chainId,
    isChainSelector,
    isConnected,
    allowedChainIDs,
    HEADER_NAVIGATION_LINKS,
  }
}
