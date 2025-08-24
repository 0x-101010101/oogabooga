import type { Token } from '@oogabooga/graph'
import type { RToken } from '@oogabooga/graph/tines'
import type { Address } from 'abitype'
import type { FactoryOrigamiV2, OrigamiV2VaultState } from '../OrigamiV2'

export type FactoryOpenState = FactoryOrigamiV2 & {
  extractor: Address
  psm: Address
  osbgt: Token
}

export type OpenStateVaultState = Omit<OrigamiV2VaultState, 'withdrawalFee'> & {
  entryFee: bigint
  exitFee: bigint
  isExtractorFeeExempt: boolean
  osbgt: RToken
  totalShares: bigint
}
