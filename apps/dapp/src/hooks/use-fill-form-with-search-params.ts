import type { Token } from '@/api/ob-api/types'
import { useSwapFormContext } from '@/hooks/use-swap-form-context'
import { DEFAULT_FROM_TOKEN, DEFAULT_TO_TOKEN } from '@/lib/constants'
import { formatWithSpaces, isEqualAddress } from '@/lib/utils'
import { useOBStore } from '@/store/store'
import { useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useState } from 'react'
import type { Address } from 'viem'

const setTokenFromParams = (
  tokenAddressParam: Address | null,
  tokens: Token[],
  currentToken: Token,
  setToken: (token: Token) => void,
) => {
  if (tokenAddressParam) {
    const paramToken = tokens.find((token) =>
      isEqualAddress(token.address, tokenAddressParam),
    )
    if (
      paramToken &&
      !isEqualAddress(paramToken.address, currentToken.address)
    ) {
      setToken(paramToken)
      return paramToken.address
    }
  }
  return currentToken.address
}

export const useFillFormWithSearchParams = () => {
  const [isFilled, setIsFilled] = useState(false)

  const searchParams = useSearchParams()

  const fromTokenAddressParam = searchParams.get('fromToken') as Address
  const toTokenAddressParam = searchParams.get('toToken') as Address
  const amountParam = searchParams.get('amount')

  const swapForm = useSwapFormContext()
  const fromTokenAmount = swapForm.watch('fromTokenAmount')

  const tokens = useOBStore.use.tokenList()
  const fromToken = useOBStore.use.fromToken()
  const toToken = useOBStore.use.toToken()

  const setFromToken = useOBStore.use.setFromToken()
  const setToToken = useOBStore.use.setToToken()

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    if (!tokens?.length) return

    const fromTokenSetAddress = setTokenFromParams(
      fromTokenAddressParam,
      tokens,
      fromToken,
      setFromToken,
    )
    const toTokenSetAddress = setTokenFromParams(
      toTokenAddressParam,
      tokens,
      toToken,
      setToToken,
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

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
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
