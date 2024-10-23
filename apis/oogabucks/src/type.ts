import type { Address, Hex } from 'viem'
import type { app } from './index.ts'

export enum RewardsStatus {
  INVALID = 'Invalid',
  PENDING = 'Pending',
  CONFIRMED = 'Confirmed',
  CONFIRMED_BY_OTHER_USER = 'Confirmed by other user',
}

export type Signature = {
  signature: Hex
  calldata: Hex
  from: Address
  to: Address
}

export type RewardsStatusResponse =
  | { status: RewardsStatus.INVALID | RewardsStatus.CONFIRMED_BY_OTHER_USER }
  | { status: RewardsStatus.PENDING; passphrase: string }
  | { status: RewardsStatus.CONFIRMED; calldata: Signature }

export type OogaBucksAPI = typeof app
