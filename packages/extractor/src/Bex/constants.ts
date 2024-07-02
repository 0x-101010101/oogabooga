export const poolIdxList = [36000, 36001, 36002] as const

export const poolIdxFeesMap = {
  36000: 0.0005,
  36001: 0.003,
  36002: 0.01,
} satisfies Record<PoolIdx, number>

export type EventType =
  | 'eventKnown'
  | 'eventUnknown'
  | 'eventIgnore'
  | 'eventRemoved'

export const PoolIdxList = [36000, 36001, 36002] as const
export type PoolIdx = (typeof PoolIdxList)[number]

// Pools are limited to these 3 types. More to be added in the future, maybe for stablecoins
export const PoolIdxFeesMap = {
  36000: 0.0005,
  36001: 0.003,
  36002: 0.01,
} satisfies Record<PoolIdx, number>
