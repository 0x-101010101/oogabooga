'use client'
import RewardsFormProvider from '@/components/providers/rewards-form-provider'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'

const queryClient = new QueryClient()

export function Providers({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <RewardsFormProvider>{children}</RewardsFormProvider>
    </QueryClientProvider>
  )
}
