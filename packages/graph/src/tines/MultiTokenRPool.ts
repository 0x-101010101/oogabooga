import { RPool } from './RPool'
import type { RToken } from './types'

export abstract class MultiTokenRPool extends RPool {
  abstract getAllTokens(): RToken[]
  abstract getMultiTokenPoolUniqueID(): string
}
