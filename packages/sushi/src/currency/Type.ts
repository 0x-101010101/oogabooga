import type { Native } from './Native.js'
import type { Token } from './Token.js'

export type Type = Native | Token

export const tags = [
  'featured',
  'memecoins',
  'stablecoins',
  'rebase',
  'bluechip',
  'custom',
] as const
export type TokenTag = (typeof tags)[number]
