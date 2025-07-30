import { useQuery } from '@tanstack/react-query'
import { getBalance, readContracts } from '@wagmi/core'
import { useState } from 'react'
import { erc20Abi } from 'viem'
import { getTokenPrices } from '@/api/ob-api/ob-api'
import type { Token } from '@/api/ob-api/types'
import { config } from '@/components/providers/providers'
import { DEFAULT_CHAIN_ID } from '@/config/env'
import { useObConfig } from '@/hooks/use-ob-config'
import { DEFAULT_BALANCE_DATA } from '@/lib/constants/constants'
import { logger } from '@/lib/pino'
import type { PriceData } from '@/lib/types'
import {
  formatPriceData,
  getNonNativeTokenAddress,
  isEqualAddress,
} from '@/lib/utils'
import { useOBStore } from '@/store/store'

export const useTokenListBalances = () => {
  const { address, chainId } = useObConfig()

  const tokenList = useOBStore.use.tokenList()
  const setTokenList = useOBStore.use.setTokenList()

  const [isFetching, setIsFetching] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [isLoaded, setIsLoaded] = useState(false)

  // fetch available USD prices for tokens
  const {
    isFetching: isUSDPriceFetching,
    refetch: fetchTokenPrices,
    isLoading: isUSDPriceLoading,
  } = useQuery({
    queryKey: ['getTokenPrices'],
    queryFn: () => getTokenPrices(chainId ?? DEFAULT_CHAIN_ID),
    enabled: false,
    refetchInterval: 6000,
  })

  const fetchTokenListBalances = async (tokens?: (Token & PriceData)[]) => {
    setIsFetching(true)
    if (!isLoaded) {
      setIsLoading(true)
      setIsLoaded(true)
    }
    const listOfTokensToUpdate = tokens || tokenList

    if (!listOfTokensToUpdate.length || !address) {
      setIsFetching(false)
      setIsLoading(false)
      return
    }

    const { data: tokenPrices } = await fetchTokenPrices()

    const nonNativeTokensFromList = listOfTokensToUpdate.filter(
      (token) => !token.isNative,
    )

    //START if we have native token in list => update it's balance separately
    const nativeTokenFromList = listOfTokensToUpdate.find(
      (token) => token.isNative,
    )

    let currentNativeToken: Token & PriceData = {
      ...nativeTokenFromList!,
      ...DEFAULT_BALANCE_DATA,
    }

    try {
      if (nativeTokenFromList) {
        const nativeTokenBalance = await getBalance(config, {
          address,
        })
        const nativeTokenPriceData = formatPriceData(
          nativeTokenBalance?.value,
          nativeTokenBalance?.decimals,
          tokenPrices,
          getNonNativeTokenAddress(
            nativeTokenFromList,
            chainId ?? DEFAULT_CHAIN_ID,
          ),
        )

        currentNativeToken = {
          ...nativeTokenFromList,
          ...nativeTokenPriceData,
        }
      }

      //END if we have native token in list => update it's balance separately

      //START update non-native tokens balances
      const contracts = nonNativeTokensFromList.map((token) => ({
        address: token.address,
        abi: erc20Abi,
        functionName: 'balanceOf',
        args: [address],
      }))

      const nonNativeTokenBalances = await readContracts(config, {
        //@ts-ignore
        contracts,
      })

      const updatedNonNativeTokenList = [...nonNativeTokensFromList].map(
        (token, i) => ({
          ...token,
          ...formatPriceData(
            // @ts-ignore
            nonNativeTokenBalances?.[i]?.result,
            token.decimals,
            tokenPrices,
            token.address,
          ),
        }),
      )

      setTokenList(
        [
          ...(nativeTokenFromList ? [currentNativeToken] : []),
          ...updatedNonNativeTokenList,
        ]
          .filter(
            (token, index, self) =>
              self.findIndex((t) =>
                isEqualAddress(t.address, token.address),
              ) === index,
          )
          .sort((a, b) => (b.usdBalance ?? 0) - (a.usdBalance ?? 0)),
      )
    } catch (e) {
      logger.error('Error fetching token balances', e)
      setIsFetching(false)
      setIsLoading(false)
    }
    //END update non-native tokens balances
    setIsFetching(false)
    setIsLoading(false)
  }

  return {
    fetchTokenListBalances,
    isFetching: isFetching || isUSDPriceFetching,
    isLoading: isLoading || isUSDPriceLoading,
  }
}
