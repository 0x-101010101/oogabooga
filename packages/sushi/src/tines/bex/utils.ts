import { isInArray, logger } from '@oogabooga/utils'
import { type PoolIdx, PoolIdxList } from './constants'

export function isValidPoolIdx(poolIdx: number): poolIdx is PoolIdx {
  if (isInArray(poolIdx, PoolIdxList)) return true
  // Silently ignore invalid poolIdx
  logger.warning(`Bex: Invalid poolIdx-${poolIdx}`)
  return false
}
