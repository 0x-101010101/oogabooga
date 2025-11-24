import { useMemo } from 'react'
import { type Address, erc20Abi } from 'viem'
import { useBalance, useReadContract } from 'wagmi'
import type { Token } from '@/api/ob-api/types'
import { useObConfig } from '@/hooks/use-ob-config'
import { useToastMessages } from '@/hooks/use-toast-messages'
import { getErrorArray } from '@/lib/utils'

const DEFAULT_DECIMALS = 18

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

  const isNative = token && typeof token !== 'string' ? token.isNative : false
  const tokenAddress =
    token && typeof token === 'string' ? token : token?.address
  const decimals =
    typeof token === 'string'
      ? DEFAULT_DECIMALS
      : (token?.decimals ?? DEFAULT_DECIMALS)

  const nativeBalance = useBalance({
    address,
    chainId,
    query: {
      enabled: !!address && enabled && !!token && isNative,
      refetchInterval,
    },
  })

  const erc20Balance = useReadContract({
    address: tokenAddress,
    chainId,
    abi: erc20Abi,
    functionName: 'balanceOf',
    args: address ? [address] : undefined,
    query: {
      enabled: !!address && enabled && !!token && !isNative,
      refetchInterval,
    },
  })

  const data = isNative
    ? nativeBalance.data
    : erc20Balance.data !== undefined && token
      ? {
          decimals,
          formatted: erc20Balance.data
            ? (Number(erc20Balance.data) / 10 ** decimals).toString()
            : '0',
          symbol: typeof token === 'string' ? '' : token.symbol,
          value: erc20Balance.data || 0n,
        }
      : undefined

  const isFetching = isNative
    ? nativeBalance.isFetching
    : erc20Balance.isFetching
  const error = isNative ? nativeBalance.error : erc20Balance.error
  const isLoading = isNative ? nativeBalance.isLoading : erc20Balance.isLoading

  const errors = useMemo(() => getErrorArray(error), [error])
  useToastMessages({ type: 'apiError', errors })

  return { data, isFetching, error, isLoading }
}
