import { formatUnits } from 'viem'

/*
   This is how sushiswap does it - they have 2 fixed decimals for balance and dollar value, and 6 significant figures for amountOut
*/
export function convertToDisplayFormat(
  num: bigint | undefined,
  decimals?: number | undefined,
) {
  const float = Number.parseFloat(formatUnits(num ?? 0n, decimals ?? 18))
  if (float > 1) return float.toFixed(2).toString()
  return float.toPrecision(2).toString()
}

export const getDynamicPrecision = (number: any) => {
  const match = Number(number)
    .toExponential()
    .match(/\d(?:\.(\d*))?e([+-]\d+)/)

  if (match) {
    const decimals = match[1] ? match[1].length : 0
    const exponent = Number.parseInt(match[2], 10)

    return Math.max(0, decimals - exponent)
  }
  return 0
}
