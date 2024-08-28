import { Address } from 'viem'

export type GetTokenPricesResult = {
  [address: Address]: number
}
