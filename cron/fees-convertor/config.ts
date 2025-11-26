import { getEnvVarsWithBase, zEVMPrivateKey } from '@oogabooga/config-manager'
import { z, zBoolean } from '@oogabooga/core/zod'
import { ChainId } from '@oogabooga/graph/chain'
import type { Address } from 'viem'

const zFeeConvertorSupportedChainIds = z
  .enum(ChainId)
  .extract(['BERACHAIN', 'HYPER_EVM', 'MONAD'])

export type FeeConvertorChainId = z.infer<typeof zFeeConvertorSupportedChainIds>

export const {
  PUBLIC_API_URL,
  TOKEN_LIST_API_URL,
  PRIVATE_KEY,
  RPC_URL,
  PONDER_DATABASE_URL,
  NODE_ENV,
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
  DRY_RUN,
  CHAIN_ID,
  PONDER_SCHEMA_ID,
} = getEnvVarsWithBase({
  PUBLIC_API_URL: z.url(),
  TOKEN_LIST_API_URL: z.url(),
  PRIVATE_KEY: zEVMPrivateKey,
  RPC_URL: z.url(),
  PONDER_DATABASE_URL: z.url(),
  DRY_RUN: zBoolean({ defaultValue: false }),
  CHAIN_ID: z.coerce.number().pipe(zFeeConvertorSupportedChainIds),
  PONDER_SCHEMA_ID: z.string(),
})

export const MINIMUM_VALUE_FOR_TOKEN_EXCHANGE = 1
export const MAXIMUM_VALUE_FOR_TOKEN_EXCHANGE = 500
export const PRICE_IMPACT_THRESHOLD = -0.01
export const OOGA_PERCENTAGE_SPLIT = 40n
export const STABLE_PERCENTAGE_SPLIT = 100n - OOGA_PERCENTAGE_SPLIT
export const MAX_SLIPPAGE = 0.01
if (NODE_ENV !== 'production' && !DRY_RUN) {
  throw new Error('Fee conversion can only run for production')
}

export const FEE_CONVERSION_DESTINATION_ADDRESS = {
  [ChainId.BERACHAIN]: '0x549943e04f40284185054145c6E4e9568C1D3241', // usdc
  [ChainId.BOTANIX]: '0x29eE6138DD4C9815f46D34a4A1ed48F46758A402', // usdc
  [ChainId.HYPER_EVM]: '0xB8CE59FC3717ada4C02eaDF9682A9e934F625ebb', // usdt0
  [ChainId.MONAD]: '0xe7cd86e13AC4309349F30B3435a9d337750fC82D', // usdt0
} as const

export const IGNORED_TOKENS = [
  '0xf4c79d0a55fdd8f9dfd13a88f7b0016b2b15d162',
  '0xf4984156ec32a49121c93d87aa8b1c002013a14c',
  '0xf293ec23ed76b1f85c0e591cf9f24d71f527d8bf',
  '0xfa21d8aaa6680402a91a09eb896f18e7e2dd159d',
  '0xefeb3802a808cabce6b2c70de0f514279f5abcc5',
  '0xee113a9d5f9fc4ff254cca461973b5d90ba58c78',
  '0xeb79fb9d2bf8720b4b3a91b1743b04ea3ee0fe88',
  // '0xd8711f912e52a78d0ddd13fca2555700c31d61f4', pt dwbera
  // '0xd70dbc661237851cb115e2cd89fe1150b66ae9c4', brberaeth check further
  // '0xd6d737d89931ab7b3dcae526b36af203ee44212b', brWETH check further
  '0xccb76e62864c94cd05815cddc75a3f745bd55724',
  '0xc0da276504911d287806dc07fbb5f9238bedb176',
  '0xb32d6f4732d82f7a22c5faf1b4bdf3530637b5fb',
  '0xb2d474be986ab7bc0b921211023edb06537b4271',
  '0xb25b94c0336bb063ac4d8401410f08682c7fa2c0',
  // '0xaa97d791afc02af30cf0b046172bb05b3c306517', dwbera to withdraw
  '0xa571cb338eb3b025c421d6f4408a2ce543ffecad',
  '0x7b0a77a7e3e6dbcb9afe9a6c1f29460b30a719e0',
  '0x6f8debee48aaf6590d6a0b070508e535eef16433',
  '0x629ba613ca77bfa5146330aad68637ce38e24c2c',
  '0x616bb37d9441aa2ff0015b4676d0ae9a124ef91c',
  '0x4a23b1a42aee2d6c11a4ee3221169e765e78dee4',
  '0x4a02c510f5a02275e2f5175f7bc513a76537f3f2',
  '0x3a67ab9c7ae9360e35975f138d279f10c2096170', // phishing, avoid
  '0x331865bf2ea19e94bbf438cf4ee590cb6392e5a9',
  '0x2b16fde2b7f9b3bbc80c6ae15b6cb7bf58a28c5f',
  '0x11a36195deddbfbb2fa3792af9c067b8ad8320f1',
  '0x0a7e1c522ad0da6daa4d401075a2df1dd2c0b996',
  '0x08449abda37c67169946aab3cc2f7e3589439865',
  '0x0461fa18a6af015984de30a208370aea6ae54573',
  '0x02b4c0b62d71d975fb36684668175afae19952d5',
] satisfies Address[]
