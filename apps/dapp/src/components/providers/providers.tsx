'use client'
import ObRainbowKitProvider from '@/components/providers/ob-rainbow-kit-provider'
import { SwapFormProvider } from '@/components/providers/swap-form-provider'
import { CONFIG, POSTHOG_KEY, WALLET_CONNECT_PROJECT_ID } from '@/config/env'
import { berachainTestnetcArtio } from '@oogabooga/core'
import { getDefaultConfig } from '@rainbow-me/rainbowkit'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import posthog from 'posthog-js'
import { PostHogProvider } from 'posthog-js/react'
import type { Chain } from 'viem'
import {
  arbitrum,
  arbitrumSepolia,
  berachainTestnetbArtio,
  mainnet,
} from 'viem/chains'
import { WagmiProvider } from 'wagmi'
import { structuralSharing } from 'wagmi/query'

export const appChains: [Chain, ...Chain[]] = [
  {
    ...berachainTestnetbArtio,
    rpcUrls: {
      default: {
        http: ['https://bartio.drpc.org'],
      },
      public: {
        http: ['https://bartio.drpc.org'],
      },
    },
  },
  arbitrumSepolia,
  arbitrum,
  mainnet,
  berachainTestnetcArtio,
]

export const config = getDefaultConfig({
  appName: 'Ooga Booga',
  projectId: WALLET_CONNECT_PROJECT_ID || '',
  chains: appChains,
  ssr: true,
  batch: {
    multicall: true,
  },
})

const queryClient = new QueryClient({
  // Fix regarding bigints https://github.com/wevm/wagmi/issues/4233
  defaultOptions: {
    queries: {
      structuralSharing,
    },
  },
})

if (typeof window !== 'undefined') {
  setTimeout(() => {
    posthog.init(POSTHOG_KEY, {
      person_profiles: 'identified_only',
      api_host: '/ingest',
      ui_host: CONFIG.POSTHOG_HOST,
    })
  }, 3000)
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        <PostHogProvider client={posthog}>
          <ObRainbowKitProvider>
            <SwapFormProvider>{children}</SwapFormProvider>
          </ObRainbowKitProvider>
        </PostHogProvider>
      </QueryClientProvider>
    </WagmiProvider>
  )
}
