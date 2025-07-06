import { useMemo } from 'react'
import type { Address } from 'viem'
import { useBalance } from 'wagmi'
import type { Token } from '@/api/ob-api/types'
import { useObConfig } from '@/hooks/use-ob-config'
import { useToastMessages } from '@/hooks/use-toast-messages'
import { getErrorArray } from '@/lib/utils'

type useTokenBalanceParams = {
  token: Token | Address | undefined
  enabled?: boolean
  refetchInterval?: number
}
export const useTokenBalance = ({
  token,
  enabled = true,
  refetchInterval,
}: useTokenBalanceParams) => {
  const { address, chainId } = useObConfig()

  const { data, isFetching, error, isLoading } = useBalance({
    address,
    ...(token && enabled
      ? typeof token === 'string'
        ? { token }
        : token.isNative
          ? {}
          : { token: token!.address }
      : undefined),
    chainId,
    query: {
      enabled: !!address && enabled && !!token,
      refetchInterval,
    },
  })

  const errors = useMemo(() => getErrorArray(error), [error])
  useToastMessages({ type: 'apiError', errors })

  return { data, isFetching, error, isLoading }
}
