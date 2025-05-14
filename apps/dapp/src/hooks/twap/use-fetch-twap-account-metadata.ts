import { getTwapUserAccountGenerationMetaData } from '@/api/ob-api/ob-api'
import type { Token, TwapAccount } from '@/api/ob-api/types'
import { MAX_UINT_DECIMAL_AMOUNT } from '@/app/strategies/lib/constants'
import { useObConfig } from '@/hooks/use-ob-config'
import type { SubAccountDeploymentParams } from '@oogabooga/twap-api/types'
import { useQuery } from '@tanstack/react-query'
import { parseUnits } from 'viem'
import type { Address } from 'viem'

interface TwapGenerationParams {
  eoa: Address
  quantity: string | undefined
  frequencyInSeconds: number
  fromToken: Token
  toToken: Token
  twapAccount: TwapAccount | undefined
}

export const useFetchTwapGenerationMetaData = (
  params: TwapGenerationParams,
  enabled = true,
) => {
  const { chainId } = useObConfig()

  const { data, error, isFetching } = useQuery({
    queryKey: [
      'TwapUserAccountGeneration',
      chainId,
      params.eoa,
      params.quantity,
      params.frequencyInSeconds,
      params.fromToken.address,
      params.toToken.address,
      params.twapAccount?.precomputedAddress,
      params.twapAccount?.feeEstimate,
    ],
    queryFn: async () => {
      if (
        !chainId ||
        !params.eoa ||
        !params.quantity ||
        !params.frequencyInSeconds ||
        !params.fromToken ||
        !params.toToken ||
        !params.twapAccount?.precomputedAddress ||
        !params.twapAccount?.feeEstimate
      ) {
        return undefined
      }

      const fromTokenAmount = '0'
      const inputAmount = String(
        parseUnits(
          String(Number(fromTokenAmount) * Number(params.quantity)),
          params.fromToken.decimals,
        ),
      )

      const perIterationAmount = String(
        parseUnits(fromTokenAmount, params.fromToken.decimals),
      )

      const metaDataParams: SubAccountDeploymentParams = {
        eoa: params.eoa,
        chainId,
        feeToken: params.fromToken.address,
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
          consoleAddress: params.twapAccount.precomputedAddress,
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
        precomputedAddress: params.twapAccount.precomputedAddress,
      }

      return await getTwapUserAccountGenerationMetaData(metaDataParams, chainId)
    },
    placeholderData: (previousData) => previousData,

    enabled:
      enabled &&
      !!(
        chainId &&
        params.eoa &&
        params.quantity &&
        params.frequencyInSeconds &&
        params.fromToken.address &&
        params.toToken.address &&
        params.twapAccount?.precomputedAddress &&
        params.twapAccount?.feeEstimate
      ),
  })

  return {
    twapAccountMeta: data,
    accountMetaError: error,
    isFetchingAccountMeta: isFetching,
  }
}
