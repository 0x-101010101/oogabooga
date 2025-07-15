import { hyperEvm } from '@oogabooga/core'
import { DEFAULT_CHAIN_ID } from '@/config/env'
import { AppTheme } from '@/lib/types'

export const getThemeByChainId = (chainId: number): AppTheme => {
  switch (chainId) {
    case hyperEvm.id:
      return AppTheme.HYPERLIQUID
    default:
      return AppTheme.BERACHAIN
  }
}

export const getCurrentTheme = (): AppTheme => {
  return getThemeByChainId(DEFAULT_CHAIN_ID)
}

export const getThemeClassName = (theme: AppTheme): string => {
  return `theme-${theme}`
}

export const getCurrentThemeClassName = (): string => {
  return getThemeClassName(getCurrentTheme())
}
