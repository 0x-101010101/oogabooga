'use client'

import AppDataFetcher from '@/components/app-data-fetcher/app-data-fetcher'
import ObRainbowKitProvider from '@/components/providers/ob-rainbow-kit-provider'
import { SwapFormProvider } from '@/components/providers/swap-form-provider'
import { CONFIG, POSTHOG_KEY, WALLET_CONNECT_PROJECT_ID } from '@/config/env'
import { getDefaultConfig } from '@rainbow-me/rainbowkit'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import posthog from 'posthog-js'
import { PostHogProvider } from 'posthog-js/react'
import { arbitrum, arbitrumSepolia, berachainTestnetbArtio } from 'viem/chains'
import { WagmiProvider } from 'wagmi'
import { structuralSharing } from 'wagmi/query'

export const config = getDefaultConfig({
  appName: 'Ooga Booga',
  projectId: WALLET_CONNECT_PROJECT_ID || '',
  chains: [berachainTestnetbArtio, arbitrumSepolia, arbitrum],
  ssr: true,
  batch: {
    multicall: {
      wait: 5000,
    },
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
  posthog.init(POSTHOG_KEY, {
    person_profiles: 'identified_only',
    api_host: '/ingest',
    ui_host: CONFIG.POSTHOG_HOST,
  })
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        <AppDataFetcher>
          <PostHogProvider client={posthog}>
            <ObRainbowKitProvider>
              <SwapFormProvider>{children}</SwapFormProvider>
            </ObRainbowKitProvider>
          </PostHogProvider>
        </AppDataFetcher>
      </QueryClientProvider>
    </WagmiProvider>
  )
}
