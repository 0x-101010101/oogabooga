import type { SubscribeToAutomationeParams } from '@oogabooga/twap-api/types'
import { useQuery } from '@tanstack/react-query'
import type { Address } from 'viem'
import { getTwapUserAccuoutAutomationMetaData } from '@/api/ob-api/ob-api'
import type { Token, TwapAccount } from '@/api/ob-api/types'
import { MAX_UINT_DECIMAL_AMOUNT } from '@/app/twap/lib/constants'
import { useObConfig } from '@/hooks/use-ob-config'

interface TwapAutomationParams {
  eoa: Address
  fromTokenAmount: bigint | undefined
  perIterationAmount: bigint | undefined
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
      params.fromTokenAmount?.toString(),
      params.perIterationAmount?.toString(),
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
        inputAmount: inputAmount.toString(),
        perIterationAmount: perIterationAmount.toString(),
        outputToken: params.toToken.address,
        outputAmount: MAX_UINT_DECIMAL_AMOUNT.toString(),
        metadata: {
          buyToken: params.toToken.address,
          chainId,
          every: params.frequencyInSeconds.toString(),
          consoleAddress: params.twapAccount.consoleAddress,
          slippage: Number(params.slippage) * 100,
          duration: (
            Number(params.frequencyInSeconds) * Number(params.quantity)
          ).toString(),
          perIterationAmountMax: perIterationAmount.toString(),
          perIterationAmountMin: perIterationAmount.toString(),
          sellToken: params.fromToken.address,
          ownerAddress: params.eoa,
          totalAmountIn: String(
            inputAmount - BigInt(params.twapAccount.feeEstimate),
          ),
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
