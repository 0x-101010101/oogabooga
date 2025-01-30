import type { Token } from '@/api/ob-api/types'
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
import { usePathname } from 'next/navigation'
import { arbitrum, arbitrumSepolia } from 'viem/chains'
import { useAccount } from 'wagmi'

export const useObConfig = () => {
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

  return {
    ...account,
    ...currentChainConfig,
    OOGA_TOKEN_DETAILS,
    STAKED_OOGA_TOKEN_DETAILS,
    chainId: isSupportedChainId(account.chainId) ? account.chainId : undefined,
    isChainSelector,
    isConnected,
    allowedChainIDs,
  }
}
