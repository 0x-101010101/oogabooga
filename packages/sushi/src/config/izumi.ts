import { ChainId } from '../chain/index.js'

export const IZUMI_SUPPORTED_CHAIN_IDS = [
  ChainId.BERACHAIN_ARTIO,
  ChainId.BERACHAIN_BARTIO,
] as const

export type IzumiChainId = (typeof IZUMI_SUPPORTED_CHAIN_IDS)[number]

export const IZUMI_INIT_CODE_HASH: Record<IzumiChainId, `0x${string}`> = {
  [ChainId.BERACHAIN_ARTIO]:
    '0xbe0bfe068cdd78cafa3ddd44e214cfa4e412c15d7148e932f8043fe883865e40',
  [ChainId.BERACHAIN_BARTIO]:
    '0xbe0bfe068cdd78cafa3ddd44e214cfa4e412c15d7148e932f8043fe883865e40',
}

export const IZUMI_FACTORY_ADDRESS: Record<IzumiChainId, `0x${string}`> = {
  [ChainId.BERACHAIN_ARTIO]: '0x64c2F1306b4ED3183E7B345158fd01c19C0d8c5E',
  [ChainId.BERACHAIN_BARTIO]: '0x64c2F1306b4ED3183E7B345158fd01c19C0d8c5E',
}
