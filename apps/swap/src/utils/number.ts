/*
   This is how sushiswap does it - they have 2 fixed decimals for balance and dollar value, and 6 significant figures for amountOut
*/
export function convertToDisplayFormat(num: number) {
  return parseFloat(num.toString()).toPrecision(2)
}
