'use client'
import ObRainbowKitProvider from '@/components/providers/ob-rainbow-kit-provider'
import { SwapFormProvider } from '@/components/providers/swap-form-provider'
import {
  CONFIG,
  POSTHOG_KEY,
  RPC_LIST,
  WALLET_CONNECT_PROJECT_ID,
} from '@/config/env'
import { getDefaultConfig } from '@rainbow-me/rainbowkit'
import {
  berasigWallet,
  binanceWallet,
  coinbaseWallet,
  metaMaskWallet,
  rabbyWallet,
  walletConnectWallet,
} from '@rainbow-me/rainbowkit/wallets'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import posthog from 'posthog-js'
import { PostHogProvider } from 'posthog-js/react'
import { useEffect } from 'react'
import type { Chain } from 'viem'
import { arbitrum, arbitrumSepolia, berachain } from 'viem/chains'
import { http, WagmiProvider, fallback } from 'wagmi'
import { structuralSharing } from 'wagmi/query'

export const appChains: [Chain, ...Chain[]] = [
  {
    ...berachain,
    contracts: {
      ...berachain.contracts,
      ensRegistry: {
        address: '0x5b22280886a2f5e09a49bea7e320eab0e5320e28',
      },
      ensUniversalResolver: {
        address: '0xddfb18888a9466688235887dec2a10c4f5effee9',
      },
    },
  },
  arbitrumSepolia,
  arbitrum,
]

export const config = getDefaultConfig({
  appName: 'Ooga Booga',
  projectId: WALLET_CONNECT_PROJECT_ID || '',
  chains: appChains,
  ssr: true,
  batch: {
    multicall: true,
  },
  transports: {
    [berachain.id]: fallback(
      RPC_LIST[berachain.id].map((rpc) => http(rpc.url)),
    ),
  },
  wallets: [
    {
      groupName: 'Popular',
      wallets: [
        berasigWallet,
        metaMaskWallet,
        binanceWallet,
        coinbaseWallet,
        rabbyWallet,
        walletConnectWallet,
      ],
    },
  ],
})

const queryClient = new QueryClient({
  // Fix regarding bigints https://github.com/wevm/wagmi/issues/4233
  defaultOptions: {
    queries: {
      structuralSharing,
    },
  },
})

export function Providers({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    posthog.init(POSTHOG_KEY, {
      person_profiles: 'identified_only',
      api_host: '/ingest',
      ui_host: CONFIG.POSTHOG_HOST,
    })
  }, [])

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
