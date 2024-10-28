import type { Hex } from 'viem'

export type PermitSignature = {
  //// r,s,v the components of the EIP-712 signature that proves the owner’s consent
  r: Hex
  s: Hex
  v: number
  // value: bigint
  // deadline: bigint
}

export type Domain = {
  name: string
  chainId: number
  verifyingContract: Hex
  version: string
}

export type PermitMessage = {
  owner: Hex
  spender: Hex
  value: bigint
  nonce: bigint
  deadline: bigint
}

export type PermitReqData = {
  permit: PermitSignature
  domain: Domain
  message: PermitMessage
}
