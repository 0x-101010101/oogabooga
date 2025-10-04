import invariant from 'tiny-invariant'
import { type Address, isAddressEqual } from 'viem'
import type { RToken } from '../types'
import type { BurveRPool } from './BurveRPool'
import { Closure } from './Closure'
import type {
  IAdjustor,
  MultiPoolConstructorParams,
  MultiPoolMetadata,
} from './types'

export class MultiPool {
  public readonly metadata: MultiPoolMetadata
  public readonly adjustor: IAdjustor
  public es: bigint[]
  public taxes: number[][]
  public vaultWithdrawalCounter: number[]
  public closures: Map<number, Closure> = new Map<number, Closure>()
  public blackListedClosures: Set<number> = new Set<number>()

  constructor({
    metadata,
    adjustor,
    es,
    taxes,
    closures,
    blackListedClosures,
  }: MultiPoolConstructorParams) {
    this.metadata = metadata
    this.adjustor = adjustor
    this.es = es
    this.taxes = taxes
    this.vaultWithdrawalCounter = Array(metadata.tokens.length).fill(0)
    closures.forEach((c) => {
      this.closures.set(c.cid, new Closure({ ...c, multiPool: this }))
    })

    if (blackListedClosures) {
      this.blackListedClosures = blackListedClosures
    }
  }

  getClosure(cid: number): Closure | undefined {
    return this.closures.get(cid)
  }

  getToken(index: number): RToken {
    invariant(this.metadata.tokens[index])

    return this.metadata.tokens[index]
  }

  getIdx(token: Address): number {
    return this.metadata.tokens.findIndex((t) =>
      isAddressEqual(t.address as Address, token),
    )
  }

  getTax(inIdx: number, outIdx: number): number {
    invariant(this.taxes[inIdx]?.[outIdx] !== undefined)
    return this.taxes[inIdx][outIdx]
  }

  // Gets the index of a token in the pool. -1 if not found.
  getTokenIdx(token: Address): number {
    return this.metadata.tokens.findIndex((t) =>
      isAddressEqual(t.address, token),
    )
  }

  // Gets the index of a vault in the pool. -1 if not found.
  getVaultIdx(vault: Address): number {
    return this.metadata.vaults.findIndex((v) =>
      isAddressEqual(v.address, vault),
    )
  }
  // Gets the index of a vault in the pool. -1 if not found.
  getVaultIdxByDolomiteMarketId(dolomiteMarketId: bigint): number {
    return this.metadata.vaults.findIndex(
      (v) => v.dolomiteMarketId === dolomiteMarketId,
    )
  }

  public cleanTmpData() {
    this.vaultWithdrawalCounter = Array(this.metadata.tokens.length).fill(0)
  }

  applyReserveChange(index: number, diff: number) {
    invariant(
      this.vaultWithdrawalCounter[index] !== undefined,
      `MultiPool[${this.metadata.address}].applyReserveChange: invalid index`,
    )
    this.vaultWithdrawalCounter[index] += diff
  }

  getVaultWithdrawalCounter(index: number): number {
    invariant(
      this.vaultWithdrawalCounter[index] !== undefined,
      `MultiPool[${this.metadata.address}].getVaultWithdrawalCounter: invalid index`,
    )
    return this.vaultWithdrawalCounter[index]
  }

  createBurveRPools(): BurveRPool[] {
    return this.closures
      .values()
      .toArray()
      .filter((c) => !this.blackListedClosures.has(c.cid))
      .flatMap((c) => c.createBurveRPools())
  }
}
