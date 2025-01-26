import type { RToken } from 'sushi/tines'
import type { Address } from 'viem'

export class TokenPriceInfo {
  address: Address
  decExp: number
  token: RToken
  parent?: TokenPriceInfo
  children: TokenPriceInfo[] = []
  direction: boolean
  poolPrice: number
  poolAddress?: Address
  poolLiquidity?: number
  totalSuccessors = 0
  changedPoolIndex?: number

  constructor(
    token: RToken,
    direction: boolean,
    poolPrice: number,
    parent?: TokenPriceInfo,
    poolAddress?: Address,
    poolLiquidity?: number,
  ) {
    this.token = token
    this.address = token.address as Address
    this.decExp = 10 ** token.decimals
    this.direction = direction
    this.poolPrice = poolPrice
    this.parent = parent
    if (parent) parent.children.push(this)
    this.poolAddress = poolAddress
    this.poolLiquidity = poolLiquidity
  }
}
