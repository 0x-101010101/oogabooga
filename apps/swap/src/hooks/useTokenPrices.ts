import { usePrice } from '@sushiswap/react-query'
import { useMemo } from 'react'
import { ChainId, Token } from 'sushi'

export default function useTokenPrices(tokenIn: Token, amountIn: string, tokenOut: Token, amountOut: number) {
  const addressIn = tokenIn.symbol === 'BERA' ? '0x5806E416dA447b267cEA759358cF22Cc41FAE80F' : tokenIn.address
  const { data: priceInData } = usePrice({
    chainId: ChainId.BERACHAIN,
    address: addressIn
  })
  const priceIn = useMemo(() => Number(amountIn) * Number(priceInData?.numerator) / Number(priceInData?.denominator), [amountIn, priceInData?.numerator, priceInData?.denominator])

  const addressOut = tokenOut.symbol === 'BERA' ? '0x5806E416dA447b267cEA759358cF22Cc41FAE80F' : tokenOut.address
  const { data: priceOutData } = usePrice({
    chainId: ChainId.BERACHAIN,
    address: addressOut, 
  })
  const priceOut = useMemo(() => Number(amountOut) * Number(priceOutData?.numerator) / Number(priceOutData?.denominator), [amountOut, priceOutData?.numerator, priceOutData?.denominator])

  return [(priceIn || 0).toFixed(2), (priceOut || 0).toFixed(2)]
}
