import { getEnvVarsWithBase, zPort } from '@oogabooga/config-manager'
import { z } from '@oogabooga/core/zod'
import { ChainId, OOGA_ADDRESS } from '@oogabooga/graph'
import { createPublicClient, http } from 'viem'
import { berachain } from 'viem/chains'

/// What port to listen
export const { PORT, SENTRY_DSN, SENTRY_ENVIRONMENT, DATABASE_URL } =
  getEnvVarsWithBase({
    PORT: zPort(90),
    DATABASE_URL: z.string().url(),
  })

export const client = createPublicClient({
  chain: berachain,
  transport: http(),
})

export const OOGA = OOGA_ADDRESS[ChainId.BERACHAIN]

export const OB_OPERATIONS = '0x3c32E9bE3880DAc0F0BdA3B5B19E6A1a120bEa5e'
export const OB_INVESTORS = '0x9e02D650d4e6522E6435597657B3C98e7C93e760'
export const OB_INVESTORS_HEDGEY = '0x2CDE9919e81b20B4B33DD562a48a84b54C48F00C'
export const OB_COMMUNITY_INCENTIVES =
  '0xEadB37114E06a9c3Ae9B6afE31dEb567CcdE1B36'
export const OB_ECOSYSTEM = '0x9596F1bA311DBb8e8a4ADd7c9e99fAa2E4Ac84b6'
export const OB_TEAM = '0x14eFEcC751494a14d624c3595651aCe3ef4bbA54'

export const VALID_ADMIN_PANEL_HASHED_KEYS = [
  '56fETPsVha8BdZEW17MR9oGkQbpx3OLla2kIlTbUdvM=',
  'QM4HHA9mLdWjKGAj9NulshbZYeHdn2AhNBd4Ds4HgW0=',
  'RZCSq+9H0Qgnak9QOI+lkSiVeMlCDLjdIfKYcs1Ow98=',
  'gxtUB2EsDQlZVyc0Tc3CYc2Gk0ZFT8nsFMVS8L5ZIMk=',
  'vyC9/qnogq+MVus5MFqAzxuYgLFAax3CGUKtMRKOGJ0=',
  'x2wr+QjIJ6JOmNay/b6fpeGDePK2YwxUPbQb8ey4l94=',
  'xtaaDZDYVQ2W6RXRBYdeDh4MsTxgu2mr/IFeZe63ARQ=',
]
