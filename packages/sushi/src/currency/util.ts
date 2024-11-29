import type { RToken } from '../tines'
import type { Token } from './Token'

export function containsToken(tokens: Token[], token: RToken): boolean {
  return tokens.some(
    (t) => t.address.toLowerCase() === token.address.toLowerCase(),
  )
}
