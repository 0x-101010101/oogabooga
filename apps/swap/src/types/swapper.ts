import type { Token } from '@/types/shared'

export enum SwapperTypes {
  Transfer = 'transfer',
  Receive = 'receive',
}

export type SwapperValue = {
  fromToken: Token
  toToken: Token
}
