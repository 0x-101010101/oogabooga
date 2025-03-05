import { IS_DEV_ENV } from '@/config/env'
import { useAllowance } from '@/hooks/use-allowance'
import { useObConfig } from '@/hooks/use-ob-config'
import { useTokenBalance } from '@/hooks/use-token-balance'
import { ObRouterAbi } from '@/lib/abi/ob-router-abi'
import {
  getTxnArgsWithMinOutput,
  isSpecialToken,
  type mapData,
} from '@/lib/swap'
import { formatBigIntTokenAmount, isBerachainMainnet } from '@/lib/utils'
import { useOBStore } from '@/store/store'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo } from 'react'
import { hexToBigInt } from 'viem'
import { usePublicClient } from 'wagmi'

export const useSpecialTokensSimulation = (
  data: ReturnType<typeof mapData>,
) => {
  const { chainId, address } = useObConfig()
  const queryClient = useQueryClient()
  const client = usePublicClient()

  const fromToken = useOBStore.use.fromToken()

  const isSpecialTokens = useMemo(() => {
    if (!chainId || !data) return false

    return (
      isSpecialToken(chainId, data.tokens[data.tokenTo].address) ||
      isSpecialToken(chainId, data.tokens[data.tokenFrom].address)
    )
  }, [chainId, data])

  const { data: fromTokenBalance } = useTokenBalance({
    token: fromToken,
    enabled: !!chainId && isSpecialTokens,
  })

  const isEnoughSpecialTokenBalance = useMemo(() => {
    if (!data?.hasExecutionArgs) return false

    return (
      Number(
        formatBigIntTokenAmount(
          fromTokenBalance?.value ?? 0n,
          fromTokenBalance?.decimals ?? 18,
        ),
      ) >=
      Number(
        formatBigIntTokenAmount(
          data?.routerArgs.swapTokenInfo.inputAmount,
          fromToken.decimals,
        ),
      )
    )
  }, [fromTokenBalance, data, fromToken])

  const { isSufficientAllowance } = useAllowance({
    token: fromToken,
    contractAddress: data?.hasExecutionArgs ? data.routerAddr : undefined,
    amount: data?.hasExecutionArgs
      ? (data.routerArgs.swapTokenInfo.inputAmount ?? 0n)
      : 0n,
    enabled:
      !!chainId &&
      isSpecialTokens &&
      isEnoughSpecialTokenBalance &&
      data?.hasExecutionArgs,
  })

  const { data: simulationResult } = useQuery({
    queryFn: async (): Promise<
      { expectedOutput: bigint; gasUsed: bigint } | undefined
    > => {
      if (!data?.hasExecutionArgs) {
        return
      }

      const res = await client?.simulate({
        blocks: [
          {
            calls: [
              {
                to: data.routerAddr,
                from: address,
                value: data.routerArgs.value ?? 0n,
                abi: ObRouterAbi,
                functionName: 'swap',
                args: getTxnArgsWithMinOutput(data),
              },
            ],
          },
        ],
      })
      if (!res) {
        return
      }
      const { data: expectedOutput, gasUsed, status } = res[0].calls[0]
      if (status === 'failure') {
        // Refresh again if the simulation fails
        queryClient.invalidateQueries({
          queryKey: ['TradeDataQueryKey'],
        })
      } else {
        return { expectedOutput: hexToBigInt(expectedOutput), gasUsed }
      }
    },
    queryKey: ['TradeDataGasCost', data?.assumedAmountOut.toString()],
    enabled:
      isSufficientAllowance &&
      isEnoughSpecialTokenBalance &&
      isSpecialTokens &&
      data?.status === 'Success' &&
      !!chainId &&
      (IS_DEV_ENV ? true : isBerachainMainnet(chainId)),
  })

  return {
    isSpecialTokens,
    simulationResult,
  }
}
