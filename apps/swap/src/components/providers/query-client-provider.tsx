import { createQueryClient } from '@sushiswap/react-query'
// import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { QueryClientProvider as QueryClientProviderRQ } from '@tanstack/react-query'
import { FC, ReactNode } from 'react'

const client = createQueryClient()

export const QueryClientProvider: FC<{ children: ReactNode }> = ({
  children
}) => (
  <QueryClientProviderRQ client={client}>
    {children}
    {/* <ReactQueryDevtools initialonlyOpen={false} /> */}
  </QueryClientProviderRQ>
)
