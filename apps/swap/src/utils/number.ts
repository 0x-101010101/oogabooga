import { formatUnits } from 'viem'

/*
   This is how sushiswap does it - they have 2 fixed decimals for balance and dollar value, and 6 significant figures for amountOut
*/
export function convertToDisplayFormat(num: bigint | undefined, decimals?: number | undefined) {
  const float = parseFloat(formatUnits(num ?? BigInt(0), decimals ?? 18))
  if (float > 1) return float.toFixed(2).toString()
  return float.toPrecision(2).toString()
}
