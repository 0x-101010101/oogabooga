import { t, tAddress } from '@oogabooga/core/elysia'

export const getByRangeSchema = t.Object({
  assetAddress: tAddress(),
  startBlock: t.String(),
  endBlock: t.String(),
})

export const getByBlockSchema = t.Object({
  assetAddress: tAddress(),
  blockNumber: t.String(),
})

export const getLatestSchema = t.Object({
  assetAddress: tAddress(),
})
