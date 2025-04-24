import type { Address } from 'viem'
import SingleSideLiquidity from '../error/SingleSideLiquidityError.js'
import { routeGasEstimates } from '../router/gas-helpers/gas-helper-config.js'
import { PoolType, RPool, type RToken } from './RPool.js'

export class IBeraRPool extends RPool {
  feeReceivorBalance: bigint
  shareholderFees: bigint
  feeShareholders: number
  constructor(
    address: Address,
    // asset
    token0: RToken,
    // vault
    token1: RToken,
    deposits: bigint,
    totalSupply: bigint,
    feeReceivorBalance: bigint,
    shareholderFees: bigint,
    feeShareholders: number,
  ) {
    super(
      address,
      token0,
      token1,
      0,
      deposits, // deposits
      totalSupply, // totalSupply
      0,
      routeGasEstimates.MINT_IBERA,
      0, // currently burn is not allowed
    )
    this.feeReceivorBalance = feeReceivorBalance
    this.shareholderFees = shareholderFees
    this.feeShareholders = feeShareholders
  }

  override updateReserves(_reserve0: bigint, _reserve1: bigint) {
    throw new Error('Method not implemented.')
  }

  override poolType(): PoolType {
    return PoolType.IBera
  }

  get deposits() {
    return this.reserve0
  }

  set deposits(deposits: bigint) {
    this.reserve0 = deposits
  }

  get totalSupply() {
    return this.reserve1
  }

  set totalSupply(totalSupply: bigint) {
    this.reserve1 = totalSupply
  }

  calcCurrentPriceWithoutFee(direction: boolean): number {
    if (direction) {
      const feeShareHolders = Number(this.feeShareholders)
      const feeReceivorBalance = Number(this.feeReceivorBalance)
      const shareholderFees = Number(this.feeShareholders)
      const totalSupply = Number(this.totalSupply)

      let compoundAmount = feeReceivorBalance - shareholderFees
      let fees = 0

      if (this.feeShareholders > 0) {
        fees = compoundAmount / feeShareHolders
        compoundAmount -= fees
      }

      // Apply compound effect to deposits
      const depositsAfterCompound = Number(this.deposits) + compoundAmount

      // If either totalSupply or deposits is zero, the exchange rate is 1:1
      if (depositsAfterCompound === 0 || totalSupply === 0) {
        return 1
      }

      // Calculate price as iBERA per BERA
      const iberaPerBera = totalSupply / depositsAfterCompound

      // Return the price in the requested direction
      return direction ? iberaPerBera : 1 / iberaPerBera
    }

    // -1 means that the other side is not supported
    return -1
  }

  override calcOutByInReal(amountIn: number, direction: boolean): number {
    if (!direction)
      throw new SingleSideLiquidity(
        this.uniqueID(),
        'Only support deposit direction',
      )
    return Math.floor(this.calcOutByIn(amountIn, direction).out)
  }

  public updateReceivorBalance(receivorBalance: bigint) {
    this.feeReceivorBalance = receivorBalance
  }

  public handleMint({
    amount,
    shares,
  }: { receiver: Address; amount: bigint; shares: bigint }) {
    this.deposits += amount
    this.totalSupply += shares
  }

  public handleBurn({
    amount,
    shares,
  }: {
    receiver: Address
    nonce: bigint
    amount: bigint
    shares: bigint
    fee: bigint
  }) {
    this.deposits -= amount
    this.totalSupply -= shares
  }

  public handleIBERASweep({ amount }: { amount: bigint }) {
    this.deposits += amount
  }
  public handleReceivorSweep({
    amount,
    fees,
  }: { receiver: Address; amount: bigint; fees: bigint }) {
    this.feeReceivorBalance -= amount + fees
    this.shareholderFees += fees
  }
  public handleSetFeeShareHolders({ to }: { from: number; to: number }) {
    this.feeShareholders = Number(to)
  }
  public handleCollect(_args: {
    receiver: Address
    amount: bigint
    sharesMinted: bigint
  }) {
    // Already accounted in sweep
    this.shareholderFees = 0n
  }

  calcOutByIn(
    amountIn: number,
    direction: boolean,
  ): { out: number; gasSpent: number } {
    if (!direction)
      throw new SingleSideLiquidity(
        this.uniqueID(),
        'Only support deposit direction',
      )

    const feeShareHolders = Number(this.feeShareholders)
    const feeReceivorBalance = Number(this.feeReceivorBalance)
    const shareholderFees = Number(this.feeShareholders)
    const totalSupply = Number(this.totalSupply)

    let compoundAmount = feeReceivorBalance - shareholderFees
    let fees = 0

    if (this.feeShareholders > 0) {
      fees = compoundAmount / feeShareHolders
      compoundAmount -= fees
    }

    const depositsAfterCompound = Number(this.deposits) + compoundAmount

    let shares: number
    if (depositsAfterCompound !== 0 && totalSupply !== 0) {
      shares = (totalSupply * amountIn) / depositsAfterCompound
    } else {
      shares = amountIn
    }

    if (shares === 0) {
      throw new Error('Invalid shares: calculated shares is zero')
    }

    return {
      out: shares,
      gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
    }
  }

  calcInByOut(
    amountOut: number,
    direction: boolean,
  ): { inp: number; gasSpent: number } {
    if (!direction)
      throw new SingleSideLiquidity(
        this.uniqueID(),
        'Only support deposit direction',
      )

    const feeShareHolders = Number(this.feeShareholders)
    const feeReceivorBalance = Number(this.feeReceivorBalance)
    const shareholderFees = Number(this.feeShareholders)
    const totalSupply = Number(this.totalSupply)
    let compoundAmount = feeReceivorBalance - shareholderFees
    let fees = 0

    if (feeShareHolders > 0) {
      fees = compoundAmount / feeShareHolders
      compoundAmount -= fees
    }

    const depositsAfterCompound = Number(this.deposits) + compoundAmount

    let amountIn

    if (depositsAfterCompound !== 0 && totalSupply !== 0) {
      // Reverse the mint calculation formula: shares = (totalSupply * amount) / deposits
      // So: amount = (shares * deposits) / totalSupply
      amountIn = (amountOut * depositsAfterCompound) / totalSupply
    } else {
      // Initial case: first deposit or after full withdrawal
      amountIn = amountOut
    }

    if (amountIn === 0) {
      throw new Error('Invalid input amount: calculated amount is zero')
    }

    return {
      inp: amountIn,
      gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
    }
  }

  override uniqueID(): string {
    return `infrared-${this.address}`
  }

  override alwaysAppropriateForPricing() {
    return true
  }
}
