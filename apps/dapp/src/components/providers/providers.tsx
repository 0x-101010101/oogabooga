'use client'
import { hyperEvm } from '@oogabooga/core'
import { type Chain, getDefaultConfig } from '@rainbow-me/rainbowkit'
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
import { berachain } from 'viem/chains'
import { fallback, http, WagmiProvider } from 'wagmi'
import { structuralSharing } from 'wagmi/query'
import ObRainbowKitProvider from '@/components/providers/ob-rainbow-kit-provider'
import { SwapFormProvider } from '@/components/providers/swap-form-provider'
import { ThemeProvider } from '@/components/providers/theme-provider'
import {
  CONFIG,
  DEFAULT_CHAIN,
  POSTHOG_KEY,
  RPC_LIST,
  WALLET_CONNECT_PROJECT_ID,
} from '@/config/env'

//check wallet connect in case adding new chains - it could lead to a bug if transport is not added
export const appChains: [Chain, ...Chain[]] = [DEFAULT_CHAIN]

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
    [hyperEvm.id]: fallback(RPC_LIST[hyperEvm.id].map((rpc) => http(rpc.url))),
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
        ...(DEFAULT_CHAIN.id === hyperEvm.id ? [] : [walletConnectWallet]),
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
    <ThemeProvider>
      <WagmiProvider config={config}>
        <QueryClientProvider client={queryClient}>
          <PostHogProvider client={posthog}>
            <ObRainbowKitProvider>
              <SwapFormProvider>{children}</SwapFormProvider>
            </ObRainbowKitProvider>
          </PostHogProvider>
        </QueryClientProvider>
      </WagmiProvider>
    </ThemeProvider>
  )
}
