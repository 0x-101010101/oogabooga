import type { SubAccountDeploymentParams } from '@oogabooga/twap-api/types'
import { useQuery } from '@tanstack/react-query'
import type { Address } from 'viem'
import { parseUnits } from 'viem'
import { getTwapUserAccountGenerationMetaData } from '@/api/ob-api/ob-api'
import type { Token, TwapAccount } from '@/api/ob-api/types'
import { MAX_UINT_DECIMAL_AMOUNT } from '@/app/twap/lib/constants'
import { useObConfig } from '@/hooks/use-ob-config'

interface TwapGenerationParams {
  eoa: Address
  quantity: string | undefined
  frequencyInSeconds: number
  fromToken: Token
  toToken: Token
  slippage: string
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
      params.slippage,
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
        !params.slippage ||
        !params.toToken ||
        !params.twapAccount?.precomputedAddress ||
        !params.twapAccount?.feeEstimate
      ) {
        return undefined
      }

      const fromTokenAmount = '0'
      const inputAmount = parseUnits(
        String(Number(fromTokenAmount) * Number(params.quantity)),
        params.fromToken.decimals,
      )

      const perIterationAmount = parseUnits(
        fromTokenAmount,
        params.fromToken.decimals,
      )

      const metaDataParams: SubAccountDeploymentParams = {
        eoa: params.eoa,
        chainId,
        feeToken: params.fromToken.address,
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
          consoleAddress: params.twapAccount.precomputedAddress,
          duration: (
            Number(params.frequencyInSeconds) * Number(params.quantity)
          ).toString(),
          slippage: Number(params.slippage) * 100,
          perIterationAmountMax: perIterationAmount.toString(),
          perIterationAmountMin: perIterationAmount.toString(),
          sellToken: params.fromToken.address,
          ownerAddress: params.eoa,
          totalAmountIn: String(
            inputAmount - BigInt(params.twapAccount.feeEstimate),
          ),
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
