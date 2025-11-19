import { z } from '@oogabooga/core/zod'
import { ChainId } from '../chain'

export const zRouterSupportedChainIds = z.enum(ChainId)

export type RouterSupportedChainId = z.infer<typeof zRouterSupportedChainIds>
