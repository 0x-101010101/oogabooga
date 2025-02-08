import type { App } from './index.ts'

export const timeUnit = ['hour', 'day', 'week', 'month', 'year'] as const
export type TimeUnit = (typeof timeUnit)[number]

export type IndexerAPI = App
