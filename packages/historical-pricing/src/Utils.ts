export const formatPrice = (
  price: number,
  precision = 28,
  scale = 12,
): string => {
  if (Number.isNaN(price) || !Number.isFinite(price)) {
    throw new Error('Invalid number')
  }
  const roundedPrice = price.toFixed(scale)
  const [integerPart, _] = roundedPrice.split('.')

  if (integerPart.length > precision - scale) {
    throw new Error(`Number exceeds the maximum precision of ${precision}`)
  }

  return roundedPrice
}
