import { _ } from '@oogabooga/core/radash'
import type { RToken } from '../tines'
import type { Token } from './Token'

export function containsToken(
  tokens: (Token | RToken)[],
  token: RToken | Token,
): boolean {
  return tokens.some(
    (t) => t.address.toLowerCase() === token.address.toLowerCase(),
  )
}

export function containsTokens(
  tokensA: (Token | RToken)[],
  tokensb: (Token | RToken)[],
): boolean {
  return _.intersects(
    tokensA.map((t) => t.address.toLowerCase()),
    tokensb.map((t) => t.address.toLowerCase()),
  )
}
