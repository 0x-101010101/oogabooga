import { createQueryClient } from '@sushiswap/react-query'
// import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { QueryClientProvider as QueryClientProviderRQ } from '@tanstack/react-query'
import React from 'react'

export function QueryClientProvider({
  children,
}: { children: React.ReactNode }) {
  const client = createQueryClient()
  return (
    <QueryClientProviderRQ client={client}>
      {children}
      {/* <ReactQueryDevtools initialonlyOpen={false} /> */}
    </QueryClientProviderRQ>
  )
}
