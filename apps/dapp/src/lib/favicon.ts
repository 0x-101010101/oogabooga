import { hyperEvm } from '@oogabooga/core'
import { berachain } from 'viem/chains'
import { DEFAULT_CHAIN_ID } from '@/config/env'

export function getFaviconPath(): string {
  switch (DEFAULT_CHAIN_ID) {
    case hyperEvm.id:
      return '/favicon-hl.ico'
    case berachain.id:
      return '/favicon.ico'
    default:
      return '/favicon.ico'
  }
}

export function getFaviconMetadata() {
  const faviconPath = getFaviconPath()

  return {
    icons: {
      icon: [{ url: faviconPath }, { url: faviconPath, type: 'image/x-icon' }],
      shortcut: faviconPath,
      apple: faviconPath,
    },
  }
}
