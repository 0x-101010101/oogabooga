import { ChainId } from '../chain/index.js'

export const BERADROME_SUPPORTED_CHAIN_IDS = [
  ChainId.BERACHAIN_ARTIO,
  ChainId.BERACHAIN_BARTIO,
] as const

export type BeradromeChainId = (typeof BERADROME_SUPPORTED_CHAIN_IDS)[number]

export const BERADROME_FACTORY_ADDRESS: Record<
  BeradromeChainId,
  `0x${string}`
> = {
  [ChainId.BERACHAIN_ARTIO]: '0x14E3dDF1b8981F5a09aC9fdE6Ac954F73eb808F2',
  [ChainId.BERACHAIN_BARTIO]: '0xB5A27c33bA2ADEcee8CdBE94cEF5576E2F364A8f',
}
