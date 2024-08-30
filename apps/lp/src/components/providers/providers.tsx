'use client'

import { CONFIG, POSTHOG_KEY } from '@/config/env'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import posthog from 'posthog-js'
import { PostHogProvider } from 'posthog-js/react'
import type { ReactNode } from 'react'

const queryClient = new QueryClient()

if (typeof window !== 'undefined') {
  posthog.init(POSTHOG_KEY, {
    person_profiles: 'identified_only',
    api_host: '/ingest',
    ui_host: CONFIG.POSTHOG_HOST,
  })
}

export function Providers({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <PostHogProvider client={posthog}>{children}</PostHogProvider>
    </QueryClientProvider>
  )
}
