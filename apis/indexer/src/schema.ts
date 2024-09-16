import { t, tAddress } from '@oogabooga/utils'

export const APYParamsSchema = t.Object({
  address: tAddress(),
})
