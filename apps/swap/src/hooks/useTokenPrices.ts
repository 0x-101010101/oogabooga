import { convertToDisplayFormat } from '@/utils/number'
import { usePrice } from '@sushiswap/react-query'
import { useMemo } from 'react'
import { ChainId, Native, Token } from 'sushi'

export default function useTokenPrices(
  tokenIn: Token | Native,
  amountIn: string,
  tokenOut: Token | Native,
  amountOut: string,
) {
  const addressIn = tokenIn.isNative
    ? '0x5806E416dA447b267cEA759358cF22Cc41FAE80F'
    : (tokenIn as Token).address
  const { data: priceInData } = usePrice({
    chainId: ChainId.BERACHAIN_ARTIO,
    address: addressIn,
  })
  const priceIn = useMemo(
    () =>
      convertToDisplayFormat(
        BigInt((+amountIn * Number(priceInData?.numerator ?? 0n)).toFixed(0)),
        (priceInData?.denominator.toString().length ?? 0) - 1,
      ),
    [amountIn, priceInData?.numerator, priceInData?.denominator],
  )

  const addressOut = tokenOut.isNative
    ? '0x5806E416dA447b267cEA759358cF22Cc41FAE80F'
    : (tokenOut as Token).address
  const { data: priceOutData } = usePrice({
    chainId: ChainId.BERACHAIN_ARTIO,
    address: addressOut,
  })
  const priceOut = useMemo(
    () =>
      convertToDisplayFormat(
        BigInt((+amountOut * Number(priceOutData?.numerator ?? 0n)).toFixed(0)),
        (priceOutData?.denominator.toString().length ?? 0) - 1,
      ),
    [amountOut, priceOutData?.numerator, priceOutData?.denominator],
  )

  return formatPrices(+priceIn, +priceOut)
}

function formatPrices(numIn: number, numOut: number) {
  let resNumIn: number | string = numIn
  let resNumOut: number | string = numOut
  const threshold = 1e-6

  if (Math.abs(numIn) < threshold && numIn !== 0) {
    resNumIn = numIn.toFixed(10).replace(/\.?0+$/, '')
  }
  if (Math.abs(numOut) < threshold && numOut !== 0) {
    resNumOut = numOut.toFixed(10).replace(/\.?0+$/, '')
  }

  return [resNumIn, resNumOut]
}
