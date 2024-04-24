import { type CreateConfigParameters, createConfig } from '@wagmi/core'
import { publicChains, publicTransports } from 'sushi/config'

export const publicWagmiConfig = {
  chains: publicChains,
  transports: publicTransports,
  batch: {
    multicall: {
      wait: 64,
    },
  },
} as const satisfies CreateConfigParameters<
  typeof publicChains,
  typeof publicTransports
>

export type PublicWagmiConfig = ReturnType<
  typeof createConfig<
    (typeof publicWagmiConfig)['chains'],
    (typeof publicWagmiConfig)['transports']
  >
>
