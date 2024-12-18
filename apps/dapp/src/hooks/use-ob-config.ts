import type { Token } from '@/api/ob-api/types'
import {
  CONFIG,
  DEFAULT_CHAIN_ID,
  type SupportedChainIds,
  isSupportedChainId,
} from '@/config/env'
import { useAccount } from 'wagmi'

export const useObConfig = () => {
  const account = useAccount()

  const currentChainConfig = account.chainId
    ? CONFIG.CHAIN_CONFIG[account.chainId as SupportedChainIds]
    : undefined

  const OOGA_TOKEN_DETAILS = {
    decimals: 18,
    symbol: 'OOGA',
    name: 'OOGA BOOGA',
    isNative: false,
    tokenURI: '/ooga-logo.png',
    address: currentChainConfig
      ? currentChainConfig.OOGA_TOKEN_ADDRESS
      : CONFIG.CHAIN_CONFIG[DEFAULT_CHAIN_ID].OOGA_TOKEN_ADDRESS,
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
      : CONFIG.CHAIN_CONFIG[DEFAULT_CHAIN_ID].SOOGA_TOKEN_ADDRESS,
    tags: ['bluechip'],
  } as Token

  const isConnected = !!(account.chainId && account.address)

  return {
    ...account,
    ...currentChainConfig,
    OOGA_TOKEN_DETAILS,
    STAKED_OOGA_TOKEN_DETAILS,
    chainId: isSupportedChainId(account.chainId) ? account.chainId : undefined,
    isConnected,
  }
}
