import type { Token } from '@/api/ob-api/types'
import { useToastMessages } from '@/hooks/use-toast-messages'
import { getErrorArray } from '@/lib/utils'
import { useMemo } from 'react'
import type { Address } from 'viem'
import { useAccount, useBalance } from 'wagmi'

type useTokenBalanceParams = {
  token: Token | Address | undefined
  enabled?: boolean
}
export const useTokenBalance = ({
  token,
  enabled = true,
}: useTokenBalanceParams) => {
  const { address } = useAccount()

  const { data, isFetching, error, isLoading } = useBalance({
    address,
    ...(token && enabled
      ? typeof token === 'string'
        ? { token }
        : token.isNative
          ? {}
          : { token: token!.address }
      : undefined),
    query: { enabled: !!address && enabled && !!token },
  })

  const errors = useMemo(() => getErrorArray(error), [error])
  useToastMessages({ type: 'apiError', errors })

  return { data, isFetching, error, isLoading }
}
