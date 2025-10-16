import { z } from '@oogabooga/core/zod'
import { ChainId } from '../chain'

export const zRouterSupportedChainIds = z
  .enum(ChainId)
  .extract(['BERACHAIN', 'HYPER_EVM', 'BERACHAIN_BEPOLIA', 'BOTANIX'])

export type RouterSupportedChainId = z.infer<typeof zRouterSupportedChainIds>
