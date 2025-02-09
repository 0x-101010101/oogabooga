import { ChainId } from '../chain/index.js'

const BERADROME_SUPPORTED_CHAIN_IDS = [
  ChainId.BERACHAIN_ARTIO,
  ChainId.BERACHAIN_BARTIO,
  ChainId.BERACHAIN,
] as const

export type BeradromeChainId = (typeof BERADROME_SUPPORTED_CHAIN_IDS)[number]

export const BERADROME_FACTORY_ADDRESS: Record<
  BeradromeChainId,
  `0x${string}`
> = {
  [ChainId.BERACHAIN_ARTIO]: '0x14E3dDF1b8981F5a09aC9fdE6Ac954F73eb808F2',
  [ChainId.BERACHAIN_BARTIO]: '0xAB5E604ec509D123003ebC023EBF17Abe7354c9E',
  [ChainId.BERACHAIN]: '0x7838CEc5B11298Ff6a9513Fa385621B765C74174',
}
