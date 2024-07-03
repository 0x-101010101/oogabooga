import {
  QueryClient,
  QueryClientProvider as QueryClientProviderRQ,
} from '@tanstack/react-query'
import type React from 'react'

export function QueryClientProvider({
  children,
}: { children: React.ReactNode }) {
  const client = new QueryClient()
  return (
    <QueryClientProviderRQ client={client}>
      {children}
      {/* <ReactQueryDevtools initialonlyOpen={false} /> */}
    </QueryClientProviderRQ>
  )
}
