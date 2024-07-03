export const ROUND_PRECISION_WEI = 4

export const PoolIdxList = [36000, 36001, 36002] as const

export type PoolIdx = (typeof PoolIdxList)[number]

export const PoolIdxFeesMap = {
  36000: 0.0005,
  36001: 0.003,
  36002: 0.01,
} satisfies Record<PoolIdx, number>
