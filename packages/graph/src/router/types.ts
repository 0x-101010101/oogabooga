import { zeroAddress } from 'viem'
import type { RToken } from '../tines'

export enum TokenType {
  NATIVE = 'NATIVE',
  ERC20 = 'ERC20',
  BENTO = 'BENTO',
}

export interface PermitData {
  value: bigint
  deadline: bigint
  v: number
  r: string
  s: string
}

export function getTokenType(token: RToken): TokenType {
  if (token.address === zeroAddress) return TokenType.NATIVE
  return typeof token.chainId === 'string' && token.chainId.startsWith('Bento')
    ? TokenType.BENTO
    : TokenType.ERC20
}

export enum RouterLiquiditySource {
  Sender = 'Sender', // msg.sender
  XSwap = 'XSwap',
}
