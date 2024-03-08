import { Token } from '@/types/shared'

export enum SwapperTypes {
  Transfer = 'transfer',
  Receive = 'receive'
}

export type InputValue = {
  token: Token;
  amount: number;
  amountInDollars: number;
}

export type SwapperValue = {
  from: InputValue,
  to: InputValue,
}
