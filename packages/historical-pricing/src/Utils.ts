import { MIN_VALUABLE_PRICE_CHANGE } from './constants'

export const makePricesRecalcForPool = (
  oldPoolPrice: number,
  newPoolPrice: number,
  sensability = MIN_VALUABLE_PRICE_CHANGE,
): boolean => {
  if (oldPoolPrice === 0) return newPoolPrice !== 0
  const diff = newPoolPrice / oldPoolPrice
  return diff > sensability || diff < 1 / sensability
}
