import { getEnvVarsWithBase, zPort } from '@oogabooga/config-manager'
import { hyperEvm } from '@oogabooga/core'
import { z } from '@oogabooga/core/zod'
import { createCoreDb } from '@oogabooga/database'
import { ChainId } from '@oogabooga/graph/chain'
import { monad } from '@oogabooga/graph/config'
import { type TokenListSupportedChain, TokenService } from '@oogabooga/tokens'
import { createPublicClient, http, type PublicClient } from 'viem'
import { berachain, berachainBepolia, botanix } from 'viem/chains'

export const {
  NODE_ENV,
  PORT,
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
  CORE_DB_URL,
  S3_ACCESS_KEY_ID,
  S3_SECRET_ACCESS_KEY,
  RPC_URL_MONAD,
} = getEnvVarsWithBase({
  CORE_DB_URL: z.url(),
  PORT: zPort(82),
  S3_ACCESS_KEY_ID: z.string(),
  S3_SECRET_ACCESS_KEY: z.string(),
  RPC_URL_MONAD: z.url(),
})

export const db = createCoreDb(CORE_DB_URL)

export const DEFAULT_CHAIN_ID = ChainId.BERACHAIN

export const tokenService = new TokenService(db)

export const publicClients = {
  [ChainId.BERACHAIN]: createPublicClient({
    chain: berachain,
    transport: http(),
  }),
  [ChainId.BERACHAIN_BEPOLIA]: createPublicClient({
    chain: berachainBepolia,
    transport: http(),
  }),
  [ChainId.HYPER_EVM]: createPublicClient({
    chain: hyperEvm,
    transport: http(),
  }),
  [ChainId.BOTANIX]: createPublicClient({
    chain: botanix,
    transport: http(),
  }),
  [ChainId.MONAD]: createPublicClient({
    chain: monad,
    transport: http(RPC_URL_MONAD),
  }),
} satisfies Record<TokenListSupportedChain, PublicClient>

export const S3_ENDPOINT =
  'https://2637e0c0688ba6afa76d206add893334.r2.cloudflarestorage.com'
export const IMAGE_DOMAIN = 'https://images.oogabooga.io'

export const s3 = new Bun.S3Client({
  endpoint: S3_ENDPOINT,
  accessKeyId: S3_ACCESS_KEY_ID,
  secretAccessKey: S3_SECRET_ACCESS_KEY,
  bucket: 'tokens',
})
