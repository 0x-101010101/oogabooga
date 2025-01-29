import { logger } from '@oogabooga/core/logger'
import {} from 'sushi'

export function checkEqual<T>(v0: T, v1: T, ...errMsg: string[]) {
  if (v0 !== v1) logger.error(`${errMsg.join(': ')}: ${v0} != ${v1}`)
}

export function checkNotEqual<T>(v0: T, v1: T, ...errMsg: string[]) {
  if (v0 === v1) logger.error(`${errMsg.join(': ')}: ${v0} != ${v1}`)
}

export const chunks = <T>(array: T[], chunkSize: number): T[][] => {
  const chunks: T[][] = []
  for (let i = 0; i < array.length; i += chunkSize) {
    chunks.push(array.slice(i, i + chunkSize))
  }
  return chunks
}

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
