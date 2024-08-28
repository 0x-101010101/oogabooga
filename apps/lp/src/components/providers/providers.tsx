'use client'

import '@rainbow-me/rainbowkit/styles.css'

import { WALLET_CONNECT_PROJECT_ID } from '@/config/env'
import { getDefaultConfig, RainbowKitProvider } from '@rainbow-me/rainbowkit'
import { berachainTestnet } from 'wagmi/chains'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { WagmiProvider } from 'wagmi'
import posthog from 'posthog-js'
import { PostHogProvider } from 'posthog-js/react'

const queryClient = new QueryClient()

posthog.init('phc_hBjc28CMKseg1tFgd6VGIUtsYXKXdnXQ8IajMOv1sws', {
  api_host: 'https://us.i.posthog.com',
  person_profiles: 'identified_only',
})

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <PostHogProvider client={posthog}>{children}</PostHogProvider>
    </QueryClientProvider>
  )
}
