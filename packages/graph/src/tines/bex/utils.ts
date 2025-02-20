import { isInArray } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { type PoolIdx, PoolIdxList } from './constants'

export function isValidPoolIdx(poolIdx: number): poolIdx is PoolIdx {
  if (isInArray(poolIdx, PoolIdxList)) return true
  // Silently ignore invalid poolIdx
  logger.warning(`Bex: Invalid poolIdx-${poolIdx}`)
  return false
}
