import type {
  Abi,
  Address,
  ContractFunctionArgs,
  ContractFunctionName,
  Narrow,
} from 'viem'

export enum FeeHolder {
  OB_ROUTER = 'OB_ROUTER',
  OB_FEE_VAULT = 'OB_FEE_VAULT',
}

export type FeeHolderValues = keyof typeof FeeHolder

export type TokenSwapInfo = {
  token: Address
  balance: bigint
  feeHolder: FeeHolderValues
  decimals: number
}

export type TokenBalance = {
  token: Address
  balance: bigint
}
export type FeeHolderTokenBalance = TokenBalance & { feeHolder: FeeHolder }

export const DEPRECATED_NATIVE_TOKEN_ADDRESS =
  '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE' satisfies Address
export const NATIVE_TOKEN_ADDRESS =
  '0x0000000000000000000000000000000000000000' satisfies Address

export const nativeTokens = [
  DEPRECATED_NATIVE_TOKEN_ADDRESS.toLowerCase(),
  NATIVE_TOKEN_ADDRESS.toLowerCase(),
]

export type FunctionParams<TAbi extends Abi | readonly unknown[] = Abi> = {
  abi: Narrow<TAbi>
  functionName: ContractFunctionName<TAbi, 'nonpayable' | 'payable'>
  args: ContractFunctionArgs<
    TAbi,
    'nonpayable' | 'payable',
    ContractFunctionName<TAbi, 'nonpayable' | 'payable'>
  >
}

export function prepareFunctionParams<TAbi extends Abi>({
  abi,
  args,
  functionName,
}: FunctionParams<TAbi>) {
  const output: {
    abi: Narrow<TAbi>
    args: ContractFunctionArgs<
      TAbi,
      'nonpayable' | 'payable',
      ContractFunctionName<TAbi, 'nonpayable' | 'payable'>
    >
    functionName: ContractFunctionName<TAbi, 'nonpayable' | 'payable'>
  } = {
    functionName: functionName as ContractFunctionName<
      TAbi,
      'nonpayable' | 'payable'
    >,
    abi,
    args,
  }

  return output
}
