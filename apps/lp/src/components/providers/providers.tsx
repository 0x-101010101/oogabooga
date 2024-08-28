'use client'

import '@rainbow-me/rainbowkit/styles.css'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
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
