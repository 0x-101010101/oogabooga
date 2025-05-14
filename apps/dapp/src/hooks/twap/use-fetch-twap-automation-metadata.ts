import { getTwapUserAccuoutAutomationMetaData } from '@/api/ob-api/ob-api'
import type { Token, TwapAccount } from '@/api/ob-api/types'
import { MAX_UINT_DECIMAL_AMOUNT } from '@/app/strategies/lib/constants'
import { useObConfig } from '@/hooks/use-ob-config'
import type { SubscribeToAutomationeParams } from '@oogabooga/twap-api/types'
import { useQuery } from '@tanstack/react-query'
import type { Address } from 'viem'

interface TwapAutomationParams {
  eoa: Address
  fromTokenAmount: string | undefined
  perIterationAmount: string | undefined
  slippage: string
  quantity: string | undefined
  frequencyInSeconds: number
  fromToken: Token
  toToken: Token
  twapAccount: TwapAccount | undefined
}

export const useFetchTwapAutomationMetaData = (
  params: TwapAutomationParams,
  automationIndex: number,
  enabled = true,
) => {
  const { chainId } = useObConfig()

  const { data, error, isFetching } = useQuery({
    queryKey: [
      'TwapUserAutomationSubscription',
      chainId,
      params.eoa,
      params.fromTokenAmount,
      params.perIterationAmount,
      params.quantity,
      params.slippage,
      params.frequencyInSeconds,
      params.fromToken.address,
      params.toToken.address,
      params.twapAccount?.consoleAddress,
      automationIndex,
    ],
    queryFn: async () => {
      if (
        !chainId ||
        !params.eoa ||
        !params.fromTokenAmount ||
        !params.perIterationAmount ||
        !params.slippage ||
        !params.quantity ||
        !params.frequencyInSeconds ||
        !params.fromToken ||
        !params.toToken ||
        !params.twapAccount?.consoleAddress
      ) {
        return undefined
      }

      const inputAmount = params.fromTokenAmount
      const perIterationAmount = params.perIterationAmount

      const metaDataParams: SubscribeToAutomationeParams = {
        eoa: params.eoa,
        chainId,
        feeEstimate: params.twapAccount.feeEstimate,
        inputToken: params.fromToken.address,
        inputAmount,
        perIterationAmount,
        outputToken: params.toToken.address,
        outputAmount: MAX_UINT_DECIMAL_AMOUNT,
        metadata: {
          buyToken: params.toToken.address,
          chainId,
          every: params.frequencyInSeconds.toString(),
          consoleAddress: params.twapAccount.consoleAddress,
          slippage: Number(params.slippage) * 100,
          duration: (
            Number(params.frequencyInSeconds) * Number(params.quantity)
          ).toString(),
          perIterationAmountMax: perIterationAmount,
          perIterationAmountMin: perIterationAmount,
          sellToken: params.fromToken.address,
          ownerAddress: params.eoa,
          totalAmountIn: (
            Number(inputAmount) - Number(params.twapAccount.feeEstimate)
          ).toString(),
          totalOrderCount: Number(params.quantity),
        },
        existingConsoleAddress: params.twapAccount.consoleAddress,
      }

      return await getTwapUserAccuoutAutomationMetaData(metaDataParams, chainId)
    },
    placeholderData: (previousData) => previousData,
    enabled:
      enabled &&
      !!(
        chainId &&
        params.eoa &&
        params.fromTokenAmount &&
        params.perIterationAmount &&
        params.slippage &&
        params.quantity &&
        params.frequencyInSeconds &&
        params.fromToken.address &&
        params.toToken.address &&
        params.twapAccount?.consoleAddress &&
        automationIndex
      ),
  })

  return {
    automationMeta: data,
    automationMetaError: error,
    isFetchingAutomationMeta: isFetching,
  }
}
