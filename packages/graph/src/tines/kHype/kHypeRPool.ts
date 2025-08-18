import { type Address, getAddress, maxUint256 } from 'viem'
import { PoolType, RPool, type RToken } from '../RPool'
import { KhypeError } from './error'

export class KhypeRPool extends RPool {
  public readonly ONE_ETHER = 1000000000000000000n

  public totalStaked: bigint
  public tokenSupply: bigint
  public totalClaimed: bigint
  public minStakeAmount: bigint
  public maxStakeAmount: bigint
  public totalSlashing: bigint
  public totalRewards: bigint

  constructor(
    address: Address,
    token0: RToken,
    token1: RToken,
    totalStaked: bigint,
    tokenSupply: bigint,
    totalClaimed: bigint,
    minStakeAmount: bigint,
    maxStakeAmount: bigint,
    totalSlashing: bigint,
    totalRewards: bigint,
  ) {
    super(getAddress(address), token0, token1, 0, -1n, -1n, 150_000, 150_000)
    this.totalStaked = totalStaked
    this.tokenSupply = tokenSupply
    this.totalClaimed = totalClaimed
    this.minStakeAmount = minStakeAmount
    this.maxStakeAmount = maxStakeAmount === 0n ? maxUint256 : maxStakeAmount
    this.totalSlashing = totalSlashing
    this.totalRewards = totalRewards
  }

  private exchangeRatio(): bigint {
    if (this.tokenSupply === 0n) return this.ONE_ETHER

    const totalHYPE =
      this.totalStaked +
      this.totalRewards -
      this.totalClaimed -
      this.totalSlashing

    return this.mulDiv(totalHYPE, this.ONE_ETHER, this.tokenSupply)
  }

  private convertToToken1(amountToken0: bigint): bigint {
    const r = this.exchangeRatio()
    return this.mulDiv(amountToken0, this.ONE_ETHER, r)
  }

  calcOutByIn(
    _amountIn: number,
    direction: boolean,
  ): { out: number; gasSpent: number } {
    const amountIn = BigInt(Math.floor(_amountIn))
    this.checkStakeLimits(amountIn)
    if (direction) {
      const net = amountIn
      const out = this.convertToToken1(net)
      return { out: Number(out), gasSpent: this.swapGasCostSell }
    }
    throw new KhypeError(
      this.uniqueID(),
      `KhypeRPool.calcOutByIn unstaking not supported`,
    )
  }

  calcInByOut(
    amountOut: number,
    direction: boolean,
  ): { inp: number; gasSpent: number } {
    if (direction) {
      const exchangeRatio = this.exchangeRatio()
      const inp = this.mulDiv(
        BigInt(Math.floor(amountOut)),
        exchangeRatio,
        this.ONE_ETHER,
      )
      this.checkStakeLimits(inp)
      return {
        inp: Number(inp),
        gasSpent: this.swapGasCostSell,
      }
    }
    throw new KhypeError(
      this.uniqueID(),
      `KhypeRPool.calcInByOut unstaking not supported`,
    )
  }

  mulDiv(a: bigint, b: bigint, denominator: bigint): bigint {
    if (denominator === 0n) {
      throw new Error('Division by zero')
    }

    const product = a * b
    const numerator = product + denominator
    return numerator / denominator
  }

  ceilMulDiv(a: bigint, b: bigint, d: bigint): bigint {
    if (d === 0n) throw new Error('KHypeRPool.ceilMulDiv: div by zero')
    return (a * b + d - 1n) / d
  }

  override calcCurrentPriceWithoutFee(direction: boolean): number {
    const exchangeRatio = this.exchangeRatio()
    if (direction) {
      const price = this.mulDiv(this.ONE_ETHER, this.ONE_ETHER, exchangeRatio)
      return Number(price)
    } else {
      const totalKHYPESupply = this.tokenSupply
      if (totalKHYPESupply === 0n) {
        return 1.0
      }
      const totalHYPE =
        this.totalStaked +
        this.totalRewards -
        this.totalClaimed -
        this.totalSlashing
      if (totalHYPE <= 0n) {
        return 0.0
      }
      const price = this.mulDiv(totalKHYPESupply, this.ONE_ETHER, totalHYPE)
      return Number(price)
    }
  }

  checkStakeLimits(amount: bigint) {
    if (amount < this.minStakeAmount) {
      throw new KhypeError(
        this.uniqueID(),
        `KhypeRPool.calcOutByIn amount is less than min staking limit: amount: ${amount} minStake: ${this.minStakeAmount}`,
      )
    }
    if (amount > this.maxStakeAmount) {
      throw new KhypeError(
        this.uniqueID(),
        `KhypeRPool.calcOutByIn amount is greater than max staking limit: amount: ${amount} maxStake: ${this.maxStakeAmount}`,
      )
    }
  }

  override poolType(): PoolType {
    return PoolType.Khype
  }

  override uniqueID(): string {
    return `${this.poolType()}-${this.address}`
  }
}
