import type { Token } from '@/api/ob-api/types'
import { CONFIG } from '@/config/env'
import { useObConfig } from '@/hooks/use-ob-config'
import { useToastMessages } from '@/hooks/use-toast-messages'
import { TRADING_LEDGER_ABI } from '@/lib/abi/trading-ledger-abi'
import { formatBigIntTokenAmount, getErrorArray } from '@/lib/utils'
import { useOBStore } from '@/store/store'
import { useEffect, useMemo } from 'react'
import type { Address } from 'viem'
import { useBalance, useReadContract } from 'wagmi'

type useTokenBalanceParams = {
  token: Token | Address | undefined
  enabled?: boolean
  isTradingCompetition?: boolean
}
export const useTokenBalance = ({
  token,
  enabled = true,
  isTradingCompetition,
}: useTokenBalanceParams) => {
  const { address, chainId } = useObConfig()
  const swapReceipts = useOBStore.use.swapReceipts()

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
      enabled: !!address && enabled && !!token && !isTradingCompetition,
    },
  })

  const {
    data: tcBalance,
    isFetching: tcIsFetching,
    error: tcError,
    refetch: refetchTcBalance,
  } = useReadContract({
    abi: TRADING_LEDGER_ABI,
    address: CONFIG.TRADING_LEDGER_CONTRACT,
    functionName: 'balanceOf',
    args: [address, typeof token === 'string' ? token : token!.address],
    query: {
      enabled: isTradingCompetition && !!chainId && !!token,
    },
  })

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    if (
      isTradingCompetition &&
      swapReceipts.length &&
      !swapReceipts[swapReceipts.length - 1].isPending
    ) {
      refetchTcBalance()
    }
  }, [swapReceipts[swapReceipts.length - 1]?.isPending, isTradingCompetition])

  const errors = useMemo(() => getErrorArray(error), [error])
  useToastMessages({ type: 'apiError', errors })

  if (isTradingCompetition) {
    const decimals = typeof token === 'string' ? 18 : (token?.decimals ?? 18)
    const symbol = typeof token === 'string' ? '' : (token?.symbol ?? '')
    return {
      data: tcBalance
        ? {
            decimals,
            formatted: formatBigIntTokenAmount(tcBalance, decimals),
            symbol,
            value: tcBalance as bigint,
          }
        : undefined,
      isFetching: tcIsFetching,
      error: tcError,
      isLoading: tcIsFetching,
    }
  }

  return { data, isFetching, error, isLoading }
}
