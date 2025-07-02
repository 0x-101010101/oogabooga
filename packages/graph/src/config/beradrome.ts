import { ChainId } from '../chain/index.js'

const BERADROME_SUPPORTED_CHAIN_IDS = [ChainId.BERACHAIN] as const

export type BeradromeChainId = (typeof BERADROME_SUPPORTED_CHAIN_IDS)[number]

export const BERADROME_FACTORY_ADDRESS: Record<
  BeradromeChainId,
  `0x${string}`
> = {
  [ChainId.BERACHAIN]: '0x7838CEc5B11298Ff6a9513Fa385621B765C74174',
}
