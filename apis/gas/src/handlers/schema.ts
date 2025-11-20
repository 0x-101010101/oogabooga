import { t, tEnumNumberLiteral } from '@oogabooga/core/elysia'
import { GAS_API_SUPPORTED_CHAIN_IDS } from '../config'

export const gasQuerySchema = t.Object({
  chainId: tEnumNumberLiteral(GAS_API_SUPPORTED_CHAIN_IDS),
})
