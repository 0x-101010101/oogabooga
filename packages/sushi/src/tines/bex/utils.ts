import { isInArray } from '@oogabooga/utils'
import { PoolIdx, PoolIdxList } from './constants'

export function isValidPoolIdx(poolIdx: number): poolIdx is PoolIdx {
  if (isInArray(poolIdx, PoolIdxList)) return true
  // Silently ignore invalid poolIdx
  console.warn(`Bex: Invalid poolIdx-${poolIdx}`)
  return false
}
