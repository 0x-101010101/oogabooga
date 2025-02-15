'use client'

import { CONFIG, POSTHOG_KEY } from '@/config/env'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import posthog from 'posthog-js'
import { PostHogProvider as PHProvider } from 'posthog-js/react'
import { type ReactNode, useEffect } from 'react'

const queryClient = new QueryClient()

export function Providers({ children }: { children: ReactNode }) {
  useEffect(() => {
    posthog.init(POSTHOG_KEY, {
      person_profiles: 'identified_only',
      api_host: '/ingest',
      ui_host: CONFIG.POSTHOG_HOST,
    })
  }, [])

  return (
    <QueryClientProvider client={queryClient}>
      <PHProvider client={posthog}>{children}</PHProvider>
    </QueryClientProvider>
  )
}
