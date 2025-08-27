import type { MultiPoolMetadata } from '@oogabooga/graph/tines'
import type { Address } from 'viem'

export type FactoryBurve = {
  poolMetadataEndpoint: string
  dolomiteMarginAddress: Address
  meadAddress: Address
}

export type MultiPoolMetadataWithBlock = MultiPoolMetadata & {
  blockNumber: bigint
}
