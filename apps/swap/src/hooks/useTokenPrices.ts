import { usePrice } from "@sushiswap/react-query"
import { useMemo } from "react"
import { ChainId, Token } from "sushi"

export default function useTokenPrices(tokenIn: Token, amountIn: number, tokenOut: Token, amountOut: number) {
  const { data: priceInData } = usePrice({
    chainId: ChainId.BERACHAIN,
    address: tokenIn.address,
  })
  const priceIn = useMemo(() => amountIn * Number(priceInData?.numerator) / Number(priceInData?.denominator), [amountIn, priceInData?.numerator, priceInData?.denominator])

  const { data: priceOutData } = usePrice({
    chainId: ChainId.BERACHAIN,
    address: tokenOut.address 
  })
  const priceOut = useMemo(() => amountOut * Number(priceOutData?.numerator) / Number(priceOutData?.denominator), [amountOut, priceOutData?.numerator, priceOutData?.denominator])

  return [(priceIn || 0).toFixed(2), (priceOut || 0).toFixed(2)]
}
