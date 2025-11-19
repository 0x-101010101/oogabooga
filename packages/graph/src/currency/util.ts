import { _ } from '@oogabooga/core/radash'
import { zeroAddress } from 'viem'
import type { ChainId } from '../chain'
import type { RToken } from '../tines'
import { Native } from './Native'
import { Token } from './Token'
import type { Type } from './Type'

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

export const formatToken = (token: Type | RToken): Type => {
  if (token.address === zeroAddress) {
    return Native.onChain(Number(token.chainId) as ChainId)
  }
  return new Token({
    chainId: Number(token.chainId),
    address: token.address,
    decimals: token.decimals,
    symbol: token.symbol,
    name: token.name,
  })
}
