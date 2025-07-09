import { useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useState } from 'react'
import { type Address, getAddress } from 'viem'
import type { Token } from '@/api/ob-api/types'
import { useObConfig } from '@/hooks/use-ob-config'
import { useSwapFormContext } from '@/hooks/use-swap-form-context'
import {
  DEFAULT_BALANCE_DATA,
  DEFAULT_FROM_TOKEN,
  DEFAULT_TO_TOKEN,
} from '@/lib/constants'
import { logger } from '@/lib/pino'
import type { PriceData } from '@/lib/types'
import { fetchTokenData, formatWithSpaces, isEqualAddress } from '@/lib/utils'
import { useOBStore } from '@/store/store'

const setTokenFromParams = (
  tokenAddressParam: Address | null,
  tokens: Token[],
  currentToken: Token,
  setToken: (token: Token) => void,
  chainId: number | undefined,
) => {
  if (!tokenAddressParam) return currentToken.address

  // biome-ignore lint/suspicious/noConsole: <explanation>
  console.log('tokens', { tokens })
  const paramToken = tokens.find((token) =>
    isEqualAddress(token.address, tokenAddressParam),
  )

  // biome-ignore lint/suspicious/noConsole: <explanation>
  console.log('setTokenFromParams', { paramToken })
  if (paramToken && !isEqualAddress(paramToken.address, currentToken.address)) {
    setToken(paramToken)
    return paramToken.address
  }

  if (!paramToken) {
    try {
      const address = getAddress(tokenAddressParam.toLowerCase())

      fetchTokenData(address, chainId).then((tokenData) => {
        if (
          tokenData?.[0].result &&
          tokenData[1].result &&
          tokenData[2].result
        ) {
          const token: Token & PriceData = {
            name: tokenData[0].result,
            symbol: tokenData[1].result,
            address,
            decimals: tokenData[2].result ?? 18,
            isNative: false,
            tags: ['custom'],
            tokenURI: undefined,
            onTwap: false,
            ...DEFAULT_BALANCE_DATA,
          }

          setToken(token)
          return token.address
        }
      })
    } catch (e) {
      logger.error('Failed to fetch custom token data', e)
    }
  }
}

export const useFillFormWithSearchParams = () => {
  const [isFilled, setIsFilled] = useState(false)
  const { chainId } = useObConfig()

  const searchParams = useSearchParams()

  const fromTokenAddressParam = searchParams.get('fromToken') as Address
  const toTokenAddressParam = searchParams.get('toToken') as Address
  const amountParam = searchParams.get('amount')

  const swapForm = useSwapFormContext()
  const fromTokenAmount = swapForm.watch('fromTokenAmount')

  const tokens = useOBStore.use.tokenList()
  // biome-ignore lint/suspicious/noConsole: <explanation>
  console.log('useFillFormWithSearchParams', { tokens })
  const fromToken = useOBStore.use.fromToken()
  const toToken = useOBStore.use.toToken()

  const setFromToken = useOBStore.use.setFromToken()
  const setToToken = useOBStore.use.setToToken()

  // biome-ignore lint/correctness/useExhaustiveDependencies: ok
  useEffect(() => {
    if (!tokens?.length) return

    const fromTokenSetAddress = setTokenFromParams(
      fromTokenAddressParam,
      tokens,
      fromToken,
      setFromToken,
      chainId,
    )
    const toTokenSetAddress = setTokenFromParams(
      toTokenAddressParam,
      tokens,
      toToken,
      setToToken,
      chainId,
    )

    if (isEqualAddress(fromTokenSetAddress, toTokenSetAddress)) {
      setFromToken(DEFAULT_FROM_TOKEN)
      setToToken(DEFAULT_TO_TOKEN)
    }

    if (amountParam && Number(amountParam) > 0 && !amountParam.includes('e')) {
      swapForm.setValue('fromTokenAmount', amountParam)
      swapForm.setValue('fromTokenStyledAmount', formatWithSpaces(amountParam))
    }
    setIsFilled(true)
  }, [tokens])

  const router = useRouter()

  // biome-ignore lint/correctness/useExhaustiveDependencies: ok
  useEffect(() => {
    const fromTokenAddress = fromToken?.address?.toUpperCase()
    const toTokenAddress = toToken?.address?.toUpperCase()
    if (!isFilled || !fromTokenAddress || !toTokenAddress) return

    const params = new URLSearchParams()

    if (fromToken) params.set('fromToken', fromTokenAddress)
    if (toToken) params.set('toToken', toTokenAddress)
    if (fromTokenAmount && !fromTokenAmount.includes('e'))
      params.set('amount', fromTokenAmount)

    router?.replace(`?${params.toString()}`)
  }, [fromToken, toToken, fromTokenAmount])
}
