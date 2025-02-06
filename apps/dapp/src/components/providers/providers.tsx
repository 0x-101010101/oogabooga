'use client'
import ObRainbowKitProvider from '@/components/providers/ob-rainbow-kit-provider'
import { SwapFormProvider } from '@/components/providers/swap-form-provider'
import {
  CONFIG,
  POSTHOG_KEY,
  WALLET_CONNECT_PROJECT_ID,
  berachainMainnet,
} from '@/config/env'
import { berachainTestnetcArtio } from '@oogabooga/core'
import { getDefaultConfig } from '@rainbow-me/rainbowkit'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import posthog from 'posthog-js'
import { PostHogProvider } from 'posthog-js/react'
import type { Chain } from 'viem'
import { arbitrum, arbitrumSepolia, berachainTestnetbArtio } from 'viem/chains'
import { WagmiProvider } from 'wagmi'
import { structuralSharing } from 'wagmi/query'

export const appChains: [Chain, ...Chain[]] = [
  {
    ...berachainTestnetbArtio,
    contracts: {
      ...berachainTestnetbArtio.contracts,
      ensRegistry: {
        address: '0xB0eef18971290b333450586D33dcA6cE122651D2',
      },
      ensUniversalResolver: {
        address: '0x41692Ef1EA0C79E6b73077E4A67572D2BDbD7057',
      },
    },
    rpcUrls: {
      default: {
        http: ['https://bartio.rpc.berachain.com'],
      },
      public: {
        http: ['https://bartio.rpc.berachain.com'],
      },
    },
  },
  arbitrumSepolia,
  arbitrum,
  berachainTestnetcArtio,
  berachainMainnet,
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
